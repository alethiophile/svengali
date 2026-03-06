// ==UserScript==
// @name         MCStories Tag Display
// @namespace    https://gregariousfrog.com/svengali
// @version      1.0
// @description  Display gregariousfrog tags on mcstories.com
// @author       Svengali
// @match        https://www.mcstories.com/*
// @match        https://mcstories.com/*
// @match        http://www.mcstories.com/*
// @match        http://mcstories.com/*
// @require      https://ajax.googleapis.com/ajax/libs/jquery/3.7.1/jquery.min.js
// @require      https://ajax.googleapis.com/ajax/libs/jqueryui/1.13.2/jquery-ui.min.js
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @connect      www.gregariousfrog.com
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    const API_BASE = 'https://www.gregariousfrog.com/svengali/servers';
    const TAG_CACHE_TTL = 24 * 60 * 60 * 1000;
    const PANEL_WIDTH = 300;

    const ATTITUDES = {
        'L': { name: 'Really Like', css: 'pro', separator: false },
        'l': { name: 'Like', css: 'pro', separator: false },
        'c': { name: 'Curious', css: 'curious', separator: true },
        'n': { name: 'Neutral', css: 'neutral', separator: false },
        'd': { name: 'Dislike', css: 'anti', separator: true },
        'D': { name: 'Really Dislike', css: 'anti', separator: false },
        's': { name: 'Squick', css: 'squick', separator: true }
    };

    const CLASS_COLORS = {
        'fd': 'DarkGreen',
        'md': 'GoldenRod',
        'ff': 'DarkRed',
        'mm': 'DarkCyan',
        'mg': 'DarkMagenta'
    };

    let masterTags = null;
    let myAttitudes = {};
    let options = { showNeutralInGauge: false };
    let currentPage = null;
    let titleData = null;
    let chapterData = null;

    GM_addStyle(`
        * {
            box-sizing: border-box;
        }
        
        #sv-panel {
            position: fixed;
            top: 0;
            right: 0;
            width: ${PANEL_WIDTH}px;
            height: 100vh;
            background: #fff;
            border-left: 1px solid #4297d7;
            z-index: 999999;
            font-family: Verdana, helvetica, arial, sans-serif;
            font-size: 8pt;
            display: flex;
            flex-direction: column;
        }
        
        #sv-panel.hidden {
            display: none;
        }
        
        #sv-handle {
            position: fixed;
            top: 0;
            right: ${PANEL_WIDTH}px;
            width: 12px;
            height: 100vh;
            background: #a6c9e2;
            border: 1px solid #4297d7;
            cursor: pointer;
            z-index: 999998;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        
        #sv-panel.hidden + #sv-handle {
            right: 0;
        }
        
        #sv-handle img {
            margin-top: 8px;
        }
        
        #sv-toolbar {
            padding: 3px;
            border-bottom: 1px solid #4297d7;
            background: #e6e6e6;
        }
        
        #sv-toolbar img {
            margin: 3px;
            cursor: pointer;
        }
        
        #sv-content {
            flex: 1;
            overflow: hidden;
            display: flex;
            flex-direction: column;
        }
        
        #sv-splash {
            padding: 10px;
            text-align: center;
        }
        
        #sv-splash img {
            width: 280px;
        }
        
        #sv-tabs {
            display: none;
            flex-direction: column;
            flex: 1;
            overflow: hidden;
        }
        
        #sv-tabs.visible {
            display: flex;
        }
        
        #sv-tab-headers {
            display: flex;
            border-bottom: 1px solid #4297d7;
            background: #e6e6e6;
        }
        
        .sv-tab-header {
            padding: 5px 10px;
            cursor: pointer;
            border-right: 1px solid #4297d7;
            background: #ccc;
        }
        
        .sv-tab-header.active {
            background: #fff;
            font-weight: bold;
        }
        
        .sv-tab-header.hidden {
            display: none;
        }
        
        .sv-tab-content {
            display: none;
            flex: 1;
            overflow: hidden;
            flex-direction: column;
        }
        
        .sv-tab-content.active {
            display: flex;
        }
        
        #sv-gauge {
            padding: 5px;
        }
        
        #sv-gauge table {
            width: 100%;
            height: 15px;
            border: 1px solid #4297d7;
            border-collapse: collapse;
            cursor: help;
        }
        
        #sv-gauge td {
            padding: 0;
        }
        
        .sv-tag-toolbar {
            padding: 2px 5px;
            border-bottom: 1px solid #4297d7;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .sv-tag-toolbar img {
            margin: 2px;
            cursor: pointer;
        }
        
        .sv-tag-list {
            flex: 1;
            overflow: auto;
            padding: 2px 5px;
        }
        
        .sv-tag-list ul {
            list-style: none;
            margin: 0;
            padding: 0;
        }
        
        .sv-tag-list li {
            padding: 2px 0 2px 15px;
            background-repeat: no-repeat;
            background-position: 0 3px;
            cursor: default;
        }
        
        .sv-tag-list li.blank { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAADlJREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGQACDAAXmQr3nN8a8wAAAABJRU5ErkJggg=='); }
        .sv-tag-list li.rightarrow { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAADtJREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGQACDAA2EAU9eNp0SAAAAABJRU5ErkJggg=='); }
        .sv-tag-list li.pro { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAD1JREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGRkZGQACDAAq0Qr3nN8a8wAAAABJRU5ErkJggg=='); }
        .sv-tag-list li.curious { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAD1JREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGRkZGQACDAAq0Qr3nN8a8wAAAABJRU5ErkJggg=='); }
        .sv-tag-list li.neutral { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAD1JREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGRkZGQACDAAq0Qr3nN8a8wAAAABJRU5ErkJggg=='); }
        .sv-tag-list li.anti { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAD1JREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGRkZGQACDAAq0Qr3nN8a8wAAAABJRU5ErkJggg=='); }
        .sv-tag-list li.squick { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAD1JREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGRkZGQACDAAq0Qr3nN8a8wAAAABJRU5ErkJggg=='); }
        
        .sv-tag-list li.pro { background-color: transparent; }
        .sv-tag-list li.curious { background-color: transparent; }
        .sv-tag-list li.neutral { background-color: transparent; }
        .sv-tag-list li.anti { background-color: transparent; }
        .sv-tag-list li.squick { background-color: transparent; }
        
        .sv-tag-list span.selected {
            font-weight: bold;
        }
        
        .sv-tag-list span {
            cursor: pointer;
        }
        
        .sv-loading {
            padding: 50px;
            text-align: center;
        }
        
        .sv-loading img {
            width: 32px;
            height: 32px;
        }
        
        .sv-not-found {
            padding: 20px;
            text-align: center;
            color: #666;
        }
        
        #sv-search-criteria {
            padding: 5px;
            font-weight: bold;
            text-align: center;
            border-bottom: 1px solid #4297d7;
        }
        
        #sv-search-results {
            flex: 1;
            overflow: auto;
        }
        
        #sv-search-results table {
            width: 100%;
            border-collapse: collapse;
        }
        
        #sv-search-results td {
            padding: 2px 5px;
        }
        
        #sv-search-results tr:nth-child(even) {
            background: #f5f5f5;
        }
        
        #sv-search-results .story-link {
            cursor: pointer;
        }
        
        #sv-search-results .story-link:hover {
            text-decoration: underline;
        }
        
        span.fd { color: DarkGreen; }
        span.md { color: GoldenRod; }
        span.ff { color: DarkRed; }
        span.mm { color: DarkCyan; }
        span.mg { color: DarkMagenta; }
        
        #sv-attitude-menu {
            position: fixed;
            display: none;
            background: #eee;
            border: 1px solid #ccc;
            padding: 0;
            margin: 0;
            list-style: none;
            z-index: 9999999;
            min-width: 120px;
        }
        
        #sv-attitude-menu li {
            padding: 0;
            margin: 0;
        }
        
        #sv-attitude-menu a {
            display: block;
            padding: 3px 10px;
            color: #333;
            text-decoration: none;
            background-repeat: no-repeat;
            background-position: 6px center;
        }
        
        #sv-attitude-menu a:hover {
            background-color: #3399ff;
            color: #fff;
        }
        
        #sv-attitude-menu li.separator {
            border-top: 1px solid #ccc;
        }
        
        .sv-dialog {
            font-family: Verdana, helvetica, arial, sans-serif;
            font-size: 8pt;
        }
        
        .sv-dialog .ui-widget-header {
            padding: 3px;
        }
        
        .sv-dialog .blue-box {
            border: 1px solid #4297d7;
            padding: 3px;
        }
        
        .sv-dialog .taglist {
            list-style: none;
            margin: 0;
            padding: 0;
        }
        
        .sv-dialog .taglist li {
            padding: 2px 0 2px 15px;
            background-repeat: no-repeat;
            background-position: 0 3px;
            cursor: pointer;
        }
        
        .sv-dialog .taglist li.selected {
            font-weight: bold;
        }
        
        .sv-dialog .filter-row {
            display: flex;
            gap: 10px;
            justify-content: center;
            padding: 3px;
        }
        
        .sv-dialog .filter-row label {
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 2px;
        }
        
        .sv-checkbox-row {
            display: flex;
            align-items: center;
            gap: 5px;
            cursor: pointer;
        }
        
        .flatlink {
            color: #4297d7;
            text-decoration: none;
            cursor: pointer;
        }
        
        .flatlink:hover {
            text-decoration: underline;
        }
        
        .ui-dialog {
            z-index: 9999999 !important;
        }
        
        .ui-widget-overlay {
            z-index: 9999998 !important;
        }
    `);

    function fetchAPI(endpoint, params) {
        return new Promise((resolve, reject) => {
            const url = `${API_BASE}/${endpoint}?${new URLSearchParams({
                ...params,
                callback: 'jsonp'
            })}`;
            
            GM_xmlhttpRequest({
                method: 'GET',
                url: url,
                headers: {
                    'Accept': 'text/javascript, application/javascript, */*; q=0.01',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                onload: (response) => {
                    try {
                        const match = response.responseText.match(/^[a-zA-Z0-9_]+\((.*)\)$/s);
                        const data = match ? JSON.parse(match[1]) : JSON.parse(response.responseText);
                        resolve(data);
                    } catch (e) {
                        reject(e);
                    }
                },
                onerror: (error) => {
                    reject(error);
                }
            });
        });
    }

    function loadOptions() {
        const saved = GM_getValue('options', '');
        if (!saved) return;
        
        saved.split(';').forEach(pair => {
            const [key, value] = pair.split('=');
            if (value && value.match(/true|false/i)) {
                options[key] = value.toLowerCase() === 'true';
            }
        });
    }

    function saveOptions() {
        const parts = [];
        for (const key in options) {
            parts.push(`${key}=${options[key]}`);
        }
        GM_setValue('options', parts.join(';'));
    }

    function loadAttitudes() {
        const saved = GM_getValue('attitudes', '');
        if (!saved) return;
        
        saved.split(';').forEach(pair => {
            const [tagId, attitude] = pair.split(',');
            if (tagId && attitude) {
                myAttitudes[tagId] = attitude;
            }
        });
    }

    function saveAttitudes() {
        const parts = [];
        for (const tagId in myAttitudes) {
            parts.push(`${tagId},${myAttitudes[tagId]}`);
        }
        GM_setValue('attitudes', parts.join(';'));
    }

    function getAttitudeCSS(tagId, tagable) {
        if (!tagable) return 'rightarrow';
        const attitude = myAttitudes[tagId];
        if (attitude && ATTITUDES[attitude]) {
            return ATTITUDES[attitude].css;
        }
        return 'neutral';
    }

    async function loadTagHierarchy() {
        const cached = GM_getValue('tagHierarchy', null);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                if (parsed.timestamp && (Date.now() - parsed.timestamp) < TAG_CACHE_TTL) {
                    return parsed.data;
                }
            } catch (e) {}
        }
        
        const data = await fetchAPI('GetTagList.php', {});
        GM_setValue('tagHierarchy', JSON.stringify({
            timestamp: Date.now(),
            data: data
        }));
        return data;
    }

    function buildTagTree(parent, data) {
        const tagable = data.tagable == 1;
        const li = $('<li class="tag">').addClass(getAttitudeCSS(data.id, tagable));
        
        const span = $('<span>')
            .attr('tagid', data.id)
            .attr('attitude', myAttitudes[data.id] || 'n')
            .text(data.name);
        
        if (data.description) {
            span.attr('title', data.description);
        }
        
        if (data.emcsa == 1) {
            span.attr('emcsa', '1');
        }
        
        if (tagable) {
            span.on('contextmenu', (e) => {
                e.preventDefault();
                showAttitudeMenu(e, span);
            });
        }
        
        li.append(span);
        
        if (data.children && data.children.tag) {
            const sublist = $('<ul class="taglist">');
            data.children.tag.forEach(child => {
                buildTagTree(sublist, child);
            });
            li.append(sublist);
        }
        
        parent.append(li);
    }

    function createMasterTags(data) {
        masterTags = $('<ul class="taglist">');
        if (data.children && data.children.tag) {
            data.children.tag.forEach(tag => {
                buildTagTree(masterTags, tag);
            });
        }
    }

    function cloneMasterTags() {
        return masterTags.clone();
    }

    function showAttitudeMenu(e, span) {
        const menu = $('#sv-attitude-menu');
        const tagId = span.attr('tagid');
        
        menu.empty();
        
        for (const code in ATTITUDES) {
            const att = ATTITUDES[code];
            const li = $('<li>').toggleClass('separator', att.separator);
            const a = $('<a>')
                .attr('href', '#' + code)
                .text(att.name)
                .on('click', (e) => {
                    e.preventDefault();
                    setAttitude(span, code);
                    menu.hide();
                });
            li.append(a);
            menu.append(li);
        }
        
        menu.css({
            left: e.pageX,
            top: e.pageY
        }).show();
        
        $(document).one('click', () => menu.hide());
    }

    function setAttitude(span, attitude) {
        const tagId = span.attr('tagid');
        const oldAttitude = span.attr('attitude') || 'n';
        const oldCSS = ATTITUDES[oldAttitude] ? ATTITUDES[oldAttitude].css : 'neutral';
        const newCSS = ATTITUDES[attitude].css;
        
        span.attr('attitude', attitude);
        
        $(`#sv-panel span[tagid="${tagId}"]`).each(function() {
            const $span = $(this);
            $span.attr('attitude', attitude);
            const li = $span.parent('li');
            li.removeClass(oldCSS).addClass(newCSS);
        });
        
        if (attitude === 'n') {
            delete myAttitudes[tagId];
        } else {
            myAttitudes[tagId] = attitude;
        }
        
        saveAttitudes();
        updatePreferenceGauges();
    }

    function parseCurrentPage() {
        const path = window.location.pathname;
        
        if (path === '/' || path.match(/^\/(index|whatsnew)\.html?$/i)) {
            return { type: 'whatsnew' };
        }
        
        const match = path.match(/^\/([^/]+)\/(?:([^/]+)\.html?)?$/);
        if (match) {
            const titleUrl = match[1];
            const chapterUrl = match[2] && match[2] !== 'index' ? match[2] : null;
            const titleName = $('h3.title:first').text().trim() || '';
            
            return {
                type: chapterUrl ? 'chapter' : 'title',
                titleUrl: titleUrl,
                chapterUrl: chapterUrl,
                titleName: titleName
            };
        }
        
        return { type: 'unknown' };
    }

    function preferenceGaugeReset($table) {
        $table.html('<tr><td style="background-color: #67C0F4"></td></tr>');
        $table.attr('title', 'No Tags assigned yet');
    }

    function preferenceGauge($table, pos, cur, neu, neg, sqk) {
        const showNeutral = options.showNeutralInGauge;
        let total = pos + cur + (showNeutral ? neu : 0) + neg + sqk;
        
        if (total === 0) {
            neu = 1;
            total = 1;
        }
        
        const tooltip = [
            pos > 0 ? `Positive: ${Math.round(pos * 100 / total)}%` : null,
            cur > 0 ? `Curious: ${Math.round(cur * 100 / total)}%` : null,
            (showNeutral && neu > 0) ? `Neutral: ${Math.round(neu * 100 / total)}%` : null,
            neg > 0 ? `Negative: ${Math.round(neg * 100 / total)}%` : null,
            sqk > 0 ? `Squick: ${Math.round(sqk * 100 / total)}%` : null
        ].filter(Boolean).join(', ');
        
        $table.attr('title', tooltip || 'No Tags');
        
        const html = '<tr>' +
            (pos > 0 ? `<td style="width: ${pos * 100 / total}%; background-color: #8BCC8A"></td>` : '') +
            (cur > 0 ? `<td style="width: ${cur * 100 / total}%; background-color: #F2D04A"></td>` : '') +
            (showNeutral && neu > 0 ? `<td style="width: ${neu * 100 / total}%; background-color: #67C0F4"></td>` : '') +
            (neg > 0 ? `<td style="width: ${neg * 100 / total}%; background-color: #F46C67"></td>` : '') +
            (sqk > 0 ? `<td style="width: ${sqk * 100 / total}%; background-color: black"></td>` : '') +
            '</tr>';
        
        $table.html(html);
    }

    function countAttitudes($list) {
        let pos = 0, cur = 0, neu = 0, neg = 0, sqk = 0;
        
        $list.find('span.selected').each(function() {
            const li = $(this).parent('li');
            if (li.hasClass('pro')) pos++;
            else if (li.hasClass('curious')) cur++;
            else if (li.hasClass('neutral')) neu++;
            else if (li.hasClass('anti')) neg++;
            else if (li.hasClass('squick')) sqk++;
        });
        
        return { pos, cur, neu, neg, sqk };
    }

    function updatePreferenceGauges() {
        if ($('#sv-tab-chapter').hasClass('active')) {
            const counts = countAttitudes($('#sv-chapter-tags'));
            preferenceGauge($('#sv-chapter-gauge table'), counts.pos, counts.cur, counts.neu, counts.neg, counts.sqk);
        }
        if ($('#sv-tab-title').hasClass('active')) {
            const counts = countAttitudes($('#sv-title-tags'));
            preferenceGauge($('#sv-title-gauge table'), counts.pos, counts.cur, counts.neu, counts.neg, counts.sqk);
        }
    }

    function revealTag($span) {
        $span.show();
        $span.parents('li:hidden').each(function() {
            $(this).show();
        });
    }

    function resetTags($list, visible, selected) {
        $list.find('li').each(function() {
            $(this).toggle(visible);
            $(this).children('span:first').toggleClass('selected', selected);
        });
    }

    function toggleTagView(checked, $list) {
        if (checked) {
            $list.find('li').hide();
            $list.find('span.selected').each(function() {
                revealTag($(this).parent());
            });
        } else {
            $list.find('li:hidden').show();
        }
    }

    function displayTitleTags(tagIds) {
        const $gauge = $('#sv-title-gauge table');
        const $list = $('#sv-title-tags');
        
        preferenceGaugeReset($gauge);
        resetTags($list, false, false);
        
        if (!tagIds || tagIds.length === 0) {
            $('#sv-title-loading').hide();
            $('#sv-title-notfound').show();
            return;
        }
        
        let pos = 0, cur = 0, neu = 0, neg = 0, sqk = 0;
        
        tagIds.forEach(tagId => {
            $list.find(`span[tagid="${tagId}"]`).each(function() {
                $(this).addClass('selected');
                revealTag($(this));
                
                const li = $(this).parent('li');
                if (li.hasClass('pro')) pos++;
                else if (li.hasClass('curious')) cur++;
                else if (li.hasClass('neutral')) neu++;
                else if (li.hasClass('anti')) neg++;
                else if (li.hasClass('squick')) sqk++;
            });
        });
        
        preferenceGauge($gauge, pos, cur, neu, neg, sqk);
        
        $('#sv-title-loading').hide();
        $('#sv-title-tags').show();
    }

    function displayChapterTags(data) {
        const $gauge = $('#sv-chapter-gauge table');
        const $list = $('#sv-chapter-tags');
        
        preferenceGaugeReset($gauge);
        resetTags($list, false, false);
        
        const tagIds = data.ChapterTags || [];
        
        if (tagIds.length === 0) {
            $('#sv-chapter-loading').hide();
            $('#sv-chapter-notfound').show();
            
            if (data.TitleTags && data.TitleTags.length > 0) {
                showTab('title');
                displayTitleTags(data.TitleTags);
            }
            return;
        }
        
        let pos = 0, cur = 0, neu = 0, neg = 0, sqk = 0;
        
        tagIds.forEach(tagId => {
            $list.find(`span[tagid="${tagId}"]`).each(function() {
                $(this).addClass('selected');
                revealTag($(this));
                
                const li = $(this).parent('li');
                if (li.hasClass('pro')) pos++;
                else if (li.hasClass('curious')) cur++;
                else if (li.hasClass('neutral')) neu++;
                else if (li.hasClass('anti')) neg++;
                else if (li.hasClass('squick')) sqk++;
            });
        });
        
        preferenceGauge($gauge, pos, cur, neu, neg, sqk);
        
        $('#sv-chapter-loading').hide();
        $('#sv-chapter-tags').show();
        
        if (data.TitleTags && data.TitleTags.length > 0) {
            $('#sv-tab-title-header').removeClass('hidden');
            displayTitleTags(data.TitleTags);
        }
    }

    async function loadTitleTags() {
        $('#sv-title-loading').show();
        $('#sv-title-notfound').hide();
        $('#sv-title-tags').hide();
        
        try {
            const data = await fetchAPI('GetTitleTags.php', {
                titlename: currentPage.titleName,
                titleurl: currentPage.titleUrl
            });
            
            titleData = data;
            displayTitleTags(data.TitleTags || []);
        } catch (e) {
            console.error('Failed to load title tags:', e);
            $('#sv-title-loading').hide();
            $('#sv-title-notfound').show();
        }
    }

    async function loadChapterTags() {
        $('#sv-chapter-loading').show();
        $('#sv-chapter-notfound').hide();
        $('#sv-chapter-tags').hide();
        
        try {
            const data = await fetchAPI('GetChapterTags.php', {
                titlename: currentPage.titleName,
                titleurl: currentPage.titleUrl,
                chapterurl: currentPage.chapterUrl
            });
            
            chapterData = data;
            displayChapterTags(data);
        } catch (e) {
            console.error('Failed to load chapter tags:', e);
            $('#sv-chapter-loading').hide();
            $('#sv-chapter-notfound').show();
        }
    }

    function showTab(tabName) {
        $('#sv-tab-headers .sv-tab-header').removeClass('active');
        $('#sv-tabs .sv-tab-content').removeClass('active');
        
        $(`#sv-tab-${tabName}-header`).addClass('active');
        $(`#sv-tab-${tabName}`).addClass('active');
    }

    async function searchOnTags(tagIds, tagNames) {
        showTab('search');
        $('#sv-search-criteria').html(
            `<span class="flatlink" title="${tagNames}">Tag Search</span>`
        );
        
        $('#sv-search-results').hide();
        $('#sv-search-loading').show();
        
        try {
            const data = await fetchAPI('SearchOnTagsV2.php', {
                tags: tagIds.join(','),
                rnd: Math.floor((1 + Math.random()) * 0xffffffff).toString()
            });
            
            displaySearchResults(data.Titles || [], true);
        } catch (e) {
            console.error('Search failed:', e);
            $('#sv-search-results').html('<p style="padding: 10px;">Search failed. Please try again.</p>');
        }
        
        $('#sv-search-loading').hide();
        $('#sv-search-results').show();
    }

    async function displaySearchResults(titles, showPercent) {
        const $results = $('#sv-search-results');
        $results.empty();
        
        if (!titles || titles.length === 0) {
            $results.html('<p style="padding: 10px;">No stories found matching these tags.</p>');
            return;
        }
        
        const table = $('<table>');
        const header = $('<tr>')
            .append('<td style="font-weight: bold">Story</td>');
        
        if (showPercent) {
            header.append('<td style="text-align: right; font-weight: bold">Match</td>');
        }
        
        table.append(header);
        table.append('<tr><td colspan="2" style="height: 5px; font-size: 2pt; border-top: 1px solid black">&nbsp;</td></tr>');
        
        const titleIds = [];
        
        titles.forEach(item => {
            if (!item) return;
            
            const parts = item.split('%%');
            const titleName = parts[0];
            const titleUrl = parts[1];
            const titleClass = parts[2] || '';
            const matchPercent = parts[3] || '0';
            
            titleIds.push(titleUrl);
            
            const displayTitle = titleName.length > 40 
                ? titleName.substring(0, 40).trim() + '…' 
                : titleName;
            
            const row = $('<tr>');
            const nameCell = $('<td>')
                .attr('title', titleName)
                .addClass('story-link')
                .on('click', () => {
                    window.location.href = `/${titleUrl}/`;
                });
            
            const nameSpan = $('<span>')
                .attr('url', titleUrl)
                .addClass(titleClass)
                .text(displayTitle);
            
            nameCell.append(nameSpan);
            row.append(nameCell);
            
            if (showPercent) {
                row.append(`<td style="vertical-align: top; text-align: right">${matchPercent}%</td>`);
            }
            
            table.append(row);
        });
        
        $results.append(table);
        
        if (titleIds.length > 0) {
            try {
                const classData = await fetchAPI('ClassesForTitles.php', {
                    ids: titleIds.join(',')
                });
                
                if (classData.Classes) {
                    classData.Classes.forEach(item => {
                        const [url, cls] = item.split('%%');
                        $(`span[url="${url}"]`).addClass(cls);
                    });
                }
            } catch (e) {
                console.error('Failed to load title classes:', e);
            }
        }
    }

    function createSearchDialog() {
        const dialog = $(`
            <div id="sv-search-dialog" class="sv-dialog" title="Search for Stories with Tags" style="display: none;">
                <table style="width: 100%;">
                    <tr>
                        <td colspan="2">
                            <div class="ui-widget-header" style="padding: 3px; margin-bottom: 5px;">Filter Available Tags</div>
                            <div class="blue-box">
                                <div class="filter-row">
                                    <label><input type="checkbox" id="filter-emcsa"> EMCSA</label>
                                    <label><input type="checkbox" id="filter-pro" checked> <span style="color: green;">●</span></label>
                                    <label><input type="checkbox" id="filter-curious" checked> <span style="color: goldenrod;">●</span></label>
                                    <label><input type="checkbox" id="filter-neutral" checked> <span style="color: #4297d7;">●</span></label>
                                    <label><input type="checkbox" id="filter-anti" checked> <span style="color: red;">●</span></label>
                                    <label><input type="checkbox" id="filter-squick" checked> <span style="color: black;">●</span></label>
                                </div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="width: 50%; vertical-align: top;">
                            <div class="ui-widget-header" style="padding: 3px;">Selected Tags</div>
                            <div class="blue-box" style="height: 200px; overflow: auto;">
                                <ul id="selected-tags" class="taglist"></ul>
                            </div>
                        </td>
                        <td style="width: 50%; vertical-align: top;">
                            <div class="ui-widget-header" style="padding: 3px;">Available Tags</div>
                            <div class="blue-box" style="height: 200px; overflow: auto;">
                                <ul id="available-tags" class="taglist"></ul>
                            </div>
                        </td>
                    </tr>
                </table>
            </div>
        `);
        
        $('body').append(dialog);
        
        dialog.dialog({
            autoOpen: false,
            width: 500,
            resizable: false,
            modal: true,
            buttons: {
                'Cancel': function() {
                    $(this).dialog('close');
                },
                'Search': function() {
                    const selected = [];
                    const names = [];
                    
                    $('#selected-tags span[tagid]').each(function() {
                        selected.push($(this).attr('tagid'));
                        names.push($(this).text());
                    });
                    
                    if (selected.length > 0) {
                        $(this).dialog('close');
                        searchOnTags(selected, names.join(', '));
                    }
                }
            }
        });
        
        return dialog;
    }

    function openSearchDialog() {
        const $available = $('#available-tags');
        const $selected = $('#selected-tags');
        
        $available.empty();
        $selected.empty();
        
        if (masterTags) {
            $available.html(cloneMasterTags());
        }
        
        $available.find('li.tag').each(function() {
            const $li = $(this);
            if ($li.hasClass('rightarrow')) return;
            
            const $span = $li.children('span:first');
            $span.css('cursor', 'pointer');
            
            $span.on('click', function() {
                const tagId = $span.attr('tagid');
                if (!tagId) return;
                
                const $existing = $selected.find(`span[tagid="${tagId}"]`);
                
                if ($existing.length) {
                    $existing.parent().remove();
                    $span.removeClass('selected');
                } else {
                    const $newLi = $('<li class="tag">').addClass($li.attr('class').replace('tag', '').trim());
                    const $newSpan = $span.clone().removeClass('selected');
                    $newSpan.on('click', function() {
                        $span.removeClass('selected');
                        $(this).parent().remove();
                    });
                    $newLi.append($newSpan);
                    $selected.append($newLi);
                    $span.addClass('selected');
                }
            });
        });
        
        filterAvailableTags();
        
        $('#sv-search-dialog input[type="checkbox"]').on('change', filterAvailableTags);
        
        $('#sv-search-dialog').dialog('open');
    }

    function filterAvailableTags() {
        const $tags = $('#available-tags');
        const emcsa = $('#filter-emcsa').is(':checked');
        const pro = $('#filter-pro').is(':checked');
        const curious = $('#filter-curious').is(':checked');
        const neutral = $('#filter-neutral').is(':checked');
        const anti = $('#filter-anti').is(':checked');
        const squick = $('#filter-squick').is(':checked');
        
        $tags.find('li').hide();
        
        if (!pro && !curious && !neutral && !anti && !squick) return;
        
        $tags.find('span[tagid]').each(function() {
            const $span = $(this);
            const $li = $span.parent('li');
            
            let show = false;
            if (pro && $li.hasClass('pro')) show = true;
            if (curious && $li.hasClass('curious')) show = true;
            if (neutral && $li.hasClass('neutral')) show = true;
            if (anti && $li.hasClass('anti')) show = true;
            if (squick && $li.hasClass('squick')) show = true;
            
            if (show && emcsa && !$span.attr('emcsa')) {
                show = false;
            }
            
            if (show) {
                revealTag($span);
            }
        });
    }

    function createOptionsDialog() {
        const dialog = $(`
            <div id="sv-options-dialog" class="sv-dialog" title="Settings" style="display: none;">
                <div class="sv-checkbox-row">
                    <input type="checkbox" id="opt-show-neutral">
                    <label for="opt-show-neutral">Show Neutral Preferences in Preference Gauges</label>
                </div>
            </div>
        `);
        
        $('body').append(dialog);
        
        dialog.dialog({
            autoOpen: false,
            width: 420,
            resizable: false,
            modal: true,
            buttons: {
                'Close': function() {
                    options.showNeutralInGauge = $('#opt-show-neutral').is(':checked');
                    saveOptions();
                    updatePreferenceGauges();
                    $(this).dialog('close');
                }
            }
        });
        
        return dialog;
    }

    function openOptionsDialog() {
        $('#opt-show-neutral').prop('checked', options.showNeutralInGauge);
        $('#sv-options-dialog').dialog('open');
    }

    function createPanel() {
        const panel = $(`
            <div id="sv-panel">
                <div id="sv-toolbar">
                    <img id="sv-btn-search" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAALEwAACxMBAJqcGAAAADhJREFUOI1jYBgFwxn8Z2D4D8P/GRi+g4HhNxgYgjEYGBiGof9n+AwMz8FgGAYAAA4tBBYvC9lHAAAAAElFTkSuQmCC" title="Search by Tags" style="width: 16px; height: 16px;">
                    <img id="sv-btn-settings" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAALEwAACxMBAJqcGAAAADhJREFUOI1jYBgFwxn8Z2D4D8P/GRi+g4HhNxgYgjEYGBiGof9n+AwMz8FgGAYAAA4tBBYvC9lHAAAAAElFTkSuQmCC" title="Settings" style="width: 16px; height: 16px;">
                    <img id="sv-btn-help" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAALEwAACxMBAJqcGAAAADhJREFUOI1jYBgFwxn8Z2D4D8P/GRi+g4HhNxgYgjEYGBiGof9n+AwMz8FgGAYAAA4tBBYvC9lHAAAAAElFTkSuQmCC" title="Help" style="width: 16px; height: 16px;">
                </div>
                <div id="sv-content">
                    <div id="sv-splash">
                        <div style="font-size: 14pt; font-weight: bold; color: #4297d7; margin-bottom: 10px;">Svengali</div>
                        <div style="color: #666;">Tag display for MCStories</div>
                        <div style="margin-top: 20px;">Right-click on tags to set your preferences.</div>
                    </div>
                    <div id="sv-tabs">
                        <div id="sv-tab-headers">
                            <div id="sv-tab-title-header" class="sv-tab-header hidden">Title</div>
                            <div id="sv-tab-chapter-header" class="sv-tab-header">Chapter</div>
                            <div id="sv-tab-search-header" class="sv-tab-header hidden">Search</div>
                        </div>
                        <div id="sv-tab-title" class="sv-tab-content">
                            <div id="sv-title-gauge" class="sv-gauge">
                                <table></table>
                            </div>
                            <div class="sv-tag-toolbar">
                                <span></span>
                                <label class="sv-checkbox-row">
                                    <input type="checkbox" id="sv-title-assigned-only">
                                    Assigned Only
                                </label>
                            </div>
                            <div class="sv-loading" id="sv-title-loading" style="display: none;">
                                <div>Loading...</div>
                            </div>
                            <div class="sv-not-found" id="sv-title-notfound" style="display: none;">
                                No tags assigned
                            </div>
                            <div class="sv-tag-list" id="sv-title-tags" style="display: none;"></div>
                        </div>
                        <div id="sv-tab-chapter" class="sv-tab-content active">
                            <div id="sv-chapter-gauge" class="sv-gauge">
                                <table></table>
                            </div>
                            <div class="sv-tag-toolbar">
                                <span></span>
                                <label class="sv-checkbox-row">
                                    <input type="checkbox" id="sv-chapter-assigned-only" checked>
                                    Assigned Only
                                </label>
                            </div>
                            <div class="sv-loading" id="sv-chapter-loading" style="display: none;">
                                <div>Loading...</div>
                            </div>
                            <div class="sv-not-found" id="sv-chapter-notfound" style="display: none;">
                                No tags assigned
                            </div>
                            <div class="sv-tag-list" id="sv-chapter-tags" style="display: none;"></div>
                        </div>
                        <div id="sv-tab-search" class="sv-tab-content">
                            <div id="sv-search-criteria"></div>
                            <div class="sv-loading" id="sv-search-loading" style="display: none;">
                                <div>Searching...</div>
                            </div>
                            <div id="sv-search-results"></div>
                        </div>
                    </div>
                </div>
            </div>
        `);
        
        const handle = $(`
            <div id="sv-handle">
                <img id="sv-handle-icon" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAIAAAFeX6E9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAADtJREFUeNpi/P//PwMDAwMDIyMjAwMDAwOYmJgYmJiZGRgZGRkZmJiZGRgZGRkZGRkZGRkZGQACDAA2EAU9eNp0SAAAAABJRU5ErkJggg==" style="width: 10px; height: 10px;">
            </div>
        `);
        
        const attitudeMenu = $('<ul id="sv-attitude-menu"></ul>');
        
        $('body').append(panel);
        $('body').append(handle);
        $('body').append(attitudeMenu);
        
        handle.on('click', () => {
            panel.toggleClass('hidden');
            handle.css('right', panel.hasClass('hidden') ? '0' : `${PANEL_WIDTH}px`);
            $('#sv-handle-icon').css('transform', panel.hasClass('hidden') ? 'scaleX(-1)' : 'scaleX(1)');
        });
        
        $('#sv-btn-search').on('click', openSearchDialog);
        $('#sv-btn-settings').on('click', openOptionsDialog);
        $('#sv-btn-help').on('click', () => {
            window.open('https://www.gregariousfrog.com/svengali/help.html', '_blank');
        });
        
        $('#sv-tab-title-header').on('click', () => showTab('title'));
        $('#sv-tab-chapter-header').on('click', () => showTab('chapter'));
        $('#sv-tab-search-header').on('click', () => showTab('search'));
        
        $('#sv-title-assigned-only').on('change', function() {
            toggleTagView(this.checked, $('#sv-title-tags'));
        });
        
        $('#sv-chapter-assigned-only').on('change', function() {
            toggleTagView(this.checked, $('#sv-chapter-tags'));
        });
        
        return panel;
    }

    async function init() {
        loadOptions();
        loadAttitudes();
        
        createPanel();
        createSearchDialog();
        createOptionsDialog();
        
        preferenceGaugeReset($('#sv-title-gauge table'));
        preferenceGaugeReset($('#sv-chapter-gauge table'));
        
        try {
            const tagData = await loadTagHierarchy();
            createMasterTags(tagData);
            
            $('#sv-title-tags').html(cloneMasterTags());
            $('#sv-chapter-tags').html(cloneMasterTags());
        } catch (e) {
            console.error('Failed to load tag hierarchy:', e);
        }
        
        currentPage = parseCurrentPage();
        
        if (currentPage.type === 'whatsnew' || currentPage.type === 'unknown') {
            $('#sv-splash').show();
            $('#sv-tabs').removeClass('visible');
            return;
        }
        
        $('#sv-splash').hide();
        $('#sv-tabs').addClass('visible');
        
        if (currentPage.type === 'chapter') {
            $('#sv-tab-title-header').removeClass('hidden');
            showTab('chapter');
            loadChapterTags();
        } else {
            showTab('title');
            loadTitleTags();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
