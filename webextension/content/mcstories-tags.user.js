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
// @grant        GM_xmlhttpRequest
// @connect      www.gregariousfrog.com
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    const API_BASE = 'https://www.gregariousfrog.com/svengali/servers';
    const TAG_CACHE_TTL = 24 * 60 * 60 * 1000;
    const PANEL_WIDTH = 300;

    function addStyle(css) {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
    }

    function getValue(key, defaultValue) {
        const val = localStorage.getItem('sv_' + key);
        return val !== null ? val : defaultValue;
    }

    function setValue(key, value) {
        localStorage.setItem('sv_' + key, value);
    }

    function deleteValue(key) {
        localStorage.removeItem('sv_' + key);
    }

    const IMAGES = {
        expandLeft: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAK3RFWHRDcmVhdGlvbiBUaW1lAE1vIDI0IEZlYiAyMDAzIDE3OjU1OjQ4ICswMTAwQSWJVgAAAAd0SU1FB9MCGhU2Afns4MIAAAAJcEhZcwAACvAAAArwAUKsNJgAAAAEZ0FNQQAAsY8L/GEFAAACZklEQVR42rWTXUiTURjHn3P2fuw7jBmVNLdRqBe1WciaNxWFVzEZgt5YUPRB2U2wggKL8Lobrcs+IIKYLekmqgu7KGdBiPQ5pzlR25ytOd937t3m+9F5t3Jb4lX0wHkvzu9//ud5/i8H4L+U8+FA87GhDOwLXF/HXA/6m7oeL0DjrQsbHA6e7Lg2Ir+OCsruE28yVWzv01OdN0bl0Iyg2H2BuLpF/SVwWu3SwH6PDT0fTwIvYmaN7RlqrnfI/S1uK3o2noKchLTVBgdGzYzybdDra9W/neZBAIYYoBJrfbGJYZIBb7tH926Kh7yGgaxUYmWDQvyut9O562tiFeKcCBzCxEDBhCBAmXvtPtfO8OIqxHjCyPaKgnHZwPPk4sE2Wwev0cHkzzzEyOQiTW4QswDuR/5DR+w+DrEwsZSH7zyAxJCzmCq2UHSx1NFXHY1bYZaTICZgECkyuo6MiGS03WborW8gbFmC+RUMEv2b0aV4igbZvJhOi6RlmYJibixLFhExDOQKosBJGJYUCmT6DyOLxpUG5rMjoRlJMRqJO1sW6fRKKk33vB+LK0hvANBWMA1bNoCXh4cTi8t9BZ4DMOjLImMNgldHg7PR5G1JyKmGZcZWZFCsYFvfj3Bk2KgjuWpVoTqrQkS9COhaf/Lj9JjRxJaYljCKxdUGJDFgHd25DxMJyxYGsNohRZOPGWDQlZdNdV2FTxGuppYBpG5TFRms1f2muEhtO44n5yT3DtIAZSQ/7ZJcZHcapgqy5Yx+fkFpsZImaMxv/JhOh6+Y/J/noCd6fj2L3Nx8+UsKukPn/vnRqvULKB7fN9xJ8goAAAAASUVORK5CYII=',
        collapseRight: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAK3RFWHRDcmVhdGlvbiBUaW1lAE1vIDI0IEZlYiAyMDAzIDE3OjU1OjQ4ICswMTAwQSWJVgAAAAd0SU1FB9MCGhU5CAeoRKkAAAAJcEhZcwAACvAAAArwAUKsNJgAAAAEZ0FNQQAAsY8L/GEFAAACdUlEQVR42q2T20tUQRzHvzPnzLnsRWtzhWXzhq03yFhNQYgI8qmnoAcxeimwh4KglwyK/oEgpBDCQihIsJtIUdFLSIkvPoSFZoipuZp3d3Xds8dzZpuzi7YmvkQD5wdzPt/f9zfzmxngv4yq9tbDzc/XUf3kwS5W232l/Ez3HKq72vbMrzn3YqHv61LqVGsfR03PpWxW39I//3F4JdV49QNH+OWFv3OpEzYMrvaPLKOyMkDyD/I7aHhdtyUwbK59EiwcDpIDQeseanuP7DJIWBxjixaGZuII1YVUqsSe4uQbX9o8uYGxBRNfpuOorC93UU/8GU4M5OwwMLlEJ2I2JlZsjMybYBWHimHPPAZSxLBX6WTUxviqjdGlTbCy0hDIYueWgeQEpaLphrU/j00K0botwdZ0wOstQ+57k6nacSvXn2Yxi2aYS6mC7/QafnQNpFeQJDJmEhSmrACaCsgyECgEfAXXTUslEYMgSZlgmqgmNAVBYJ90y8mVnbBJKCxHoIqpJGVEuqjEedSk1LdJnHkqwxxzx4iQje0e2FQGV0RlVc0kut3AVITDYhdtRf/DnM/rBaZnU7A8l7cNCGMEunBN788lWh8HFqO38arxLdx+AlXLJHs84sgSwHzsLnqP9WxvQWIK5SKZp5w/Ypmj3/uxXn0zzXQX5a4sNvh5EHmeazuOkWkM7hyn86LC0PAScqua8c5vOUwVlXWvmmEj36LQi5pw/6i5w0BWaLSkUII8Nc0h559HR+DnloCp8lpxIYMciYh957XgUcl49k1M3wOj6OzK2q9oTXLZasPDUEe2IFHakkjMzjYYc0Y7Osv2flD/On4DuC7c8nboTqAAAAAASUVORK5CYII=',
        searchOnTags: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAnJJREFUeNp8U0tPE1EU/mY6zBTTopQ09kGBpERN1I1piAk1Log7XNQEXWhCSLpRFxg3xrhH4y+QUm11hZjw8B/wA1wYin0kBomFlAK2BWKn7Ty85/Yd1Dtzcufe893znfPdM8Kz5y/QGKaqqqhWq9BqGiqVCkzTFHxDPui63uWjWWCDDomt0+zxDfrg9/uhGRodru+z2TAMeD1ejI6OclznaAV4/XIukMvlMB4cx/WxMbYjgJMwvGmYCN4IoteqQC2reB9/G2ieE6gEwzSW1d9qqJ5mjTOenBx9unDp4t38Xh6y3LMkWXqmKHXyNWyFEdyRGA9M3QxN3p6Eo78fyWQS6XQaW1s/pihfKqHPfhYTtyYw0O9AKpVCJpMhf8hisUAkAJmmaajVaiRYvW7dYGuNr4mRZvITjtZtDYT6B0WTJInPVLtu6JiZmcaVq5d5QFG0cJ8oii1xySTKUa2o+Li4xBiqpAfA3lKxGGWsYcrk8NdBdG11NUwCEjvdBAViRxclTdPx9MksbH12FAtFFAoFlEolRCLRcJPR4RgIP370EPYOzPHxEWKxD/ckuqevG5twu89jN7uL7Z/byGazvJxYLI79/X04nU5sJDbhcrUxOztZXiovSGjowDcYY926NWndewMjCGI7QGc3Nu+ZN9eruUD8XTTwVwzTiotIUUaGBqFYz0CRZXg8LlQr1/BmfgH3H0x/GR4Z5v/FCPsnFGtvF2Y+sgCJUlxe+Qy314vDg0Ps5XPIs5aWZaWVch2zdgqjKFZI5XJ5nTXHzW+JBG8WTddgs9lZK5+sy4yN0vwfhtTxMzuH06PI7Hvj+5+YPwIMAFhcg/3jjz9bAAAAAElFTkSuQmCC',
        settings: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAKnRFWHRDcmVhdGlvbiBUaW1lAFNvIDQgSmFuIDIwMDQgMTk6MDg6NDAgKzAxMDAUW3h/AAAAB3RJTUUH0wgICjoR7zTcUgAAAAlwSFlzAAALEgAACxIB0t1+/AAAAARnQU1BAACxjwv8YQUAAALOSURBVHjapZNdSFNhGMef8zU/5uZJcer8jM2BpJSSY5QyKMILEbrxA9JI0IsKoaQVNYmQCOqqwUSkGWSkkCDhLlplCpFpXUgyaxOH1mzL5qZucrZ5tnNO7xYbRkUXPhfnPe/zvs/v/J//eV+AfQb2t+Tg4MLNlJRd3cbG7nWdrs6o15uvMMyOShDYXoPhnGfvXnzvZGDATcbGUIg93NxclSGTUXd6e83PKivz77W0HOvieZH+nwqMxo99WVn8JZcrOFtcLK6tq1OkezxB4HkeRCICfL4dGB5+bRAE6jGGkaKhobOzvwFGRhYCTU0VkmCQBaczAJEIBzSdFh/9/jBEowLYbCvx+erq95DT6S4bHdW5iASgouJ0AY7jap7HgKIIyMxMheVlD1JAgFQqQgAOsrNpKCjIRS1GKJvNsbq0NP0h3nNPz1Otz+eRMIwcLaZDXp4E+vsnBKv166P8fNlGTU35haqqUjGGCQi6BpOT7wKos5lYbRxA09SrtraTFEkS4PEwSCYPXm9wwWy+0RFbV6s/ZYTD0fME0kughyAIrkhkl04COI7fYhiQ8fwv05BE0GjKK5XKt7eLiko2xGK+OZbHMBxycg5Ad/eZcoNh+CEqPRgHuFxb/SbT88sUBXR7+ylgmDBUVysIvz+k57gokGgXSeIIzIHD8QOUShV6R24nFJhMnX2trfefKBR5iwBCKscJyLQI+n0U4LiAJGNxVevrWzA2Zv7G89wkx+GWJCAWLMt11dcfTfV6d5APIeR2DmonjPyIIoWbIJfnglicBjHzpqbudiTqkgD0lQmL5X2P2+2jGCbgLCs7JG9oUJNzc4swP28XNBo1qFQlmFQqOb73JCbPgd3+Yo2ma+ZYNvxyfJzolEq/qAsLS1UWyxt2e9t7xGr97LDbV05sbvqNTufM9H9vmVZ77WJj4y1Wq736IJGrre2S7vf2/hE/AZWMTPXgVqBtAAAAAElFTkSuQmCC',
        help: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAptJREFUeNpkU01IVFEU/u57896dcZqxGLPQEkqLwoRaSBBREmRBkLpqkwRGP5S7khYt+tmFtgisoEUba+Ei1EULFSqHfhZiBPaDEw7l2IDTjDkzZG/Gmfc6584PWgcul3PO9333nPPeEfjHqk4P3c/nnS7HcdwO+YKPEJaui8fxJx2XV2MJo/LKNnYOtxpCjLY21+JgUzWq/JIATAbiqQxeT8cwNvkDK45z7OdA+9gaASZvqpSjV081IbGcw/inBL5E01jOOqgwBXbX+HC0MYBAhQt9g9NYSGaUCAtoLOCil2+f2Yd34TQevoxg/zY/vvUeRuxei7rZ5zjnGcf4UuUa99x1vAETs0lMzSXhNjXcbG9AMLSIup4gXs0sKl8amsozjvHMUwK2bZ+t3VyJ99/TVK6LjqGU+0YjCKyT6H8xr3xp6CrPOMYzr1A9hJxLZuGhF2jaMCnS0julBmhS7FZbvRJgsttQHYPxzCu2DyStHKR0FbvSIW0HmZyNGye3o7HGi4tPQ/B6XDB0DSW8KH4/roACeaXOr7IRHzbdR3ZtwPWRMCK/LHhNHZomigJ5rqAk4GTtvG1K6p36Kgsw8sSDj/SqgM9jQNcKBE3TkMtRBcQrDNFKDEejS6iQOlWh0ww0NQcXEZ9f2gNJPn8BjnOecYxnnhKIPzvX83lmARb15aGX3DQLkwYmzcJM+Gaf45xnHOOZpwR4qLnIm+7xiRlkrBV43Qa8BPbR0C4MhtXNPsc5zzjGMw/FXWHzrz90pVPfcqC/ee9W7Kyvht9rlnch9TuL0GwMkx8iyM+/7V4K3h0gTmrNMrEInR2BjkfXhCfQRoM0y7+rQNb5kxhJDJ2/Q+5XJv+3jausjk6g2F7J+PMkSmWvXue/AgwAAsgW/loR4LMAAAAASUVORK5CYII=',
        bulletGreen: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAAEGSURBVHjajJA9aoVAEMdHd5GHimhlsXiAgDdI8ZpXbZH+gfdIlRTJDZIrPAjkAJ4kVRQsxEIbLfzADyQzwyssM/Bn+c/8dmYY4/J9gXtcUQlK332KuqG+yMht2+h9833/JYoiUEoxVVWVLstSd133gPZVqCd19TzvI45jQBj2fWc5jsO+bdvzOI6/clmWJAxDEELAPM9wDMpRrWmaRGJR4w/Isoy7uK7LUN/3MAwDGIZBDTSBQCCO4PcYtm1DEAQ8icB0XVdN+1iWxftRmKbJINYITE3c8VYUBUgpefmjKEc1YsTp8fQzTZPAM5ypC16Au9V1DXmeA+bfccqnETwH/zr4nwADAJ/LgXQQOhtNAAAAAElFTkSuQmCC',
        bulletYellow: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAAEsSURBVHjabJDLSsNAFIb/yU1JW02wLkpFENwIblyKoPvsXLio5lUsRR/BJ1Cqght3eQXpyoURhSql2irUSKpkciMGT0IKFhz4Bs45H/8Mhz1fYXIahEkYRW0RbeIyK6QkyZtHs9WNQ231AHMru3nju3dtjJ/OjdC5XaOyyexTNNTq+kV9swWlXMffE3tDDG9a8B17X4pjmLXlbSgyRUf9KVGRgXmajd9sU4oiGFLSx1f3DEppkVJrRdo7Yv4BiTHkDl348V/A3QFi351OVHWU9KVMRCZaAfeMilZBpDCkaZpLgiBgRi2Dcy8TLYH+2O49DiALHJoGghUg72WzzBH3tmBznoruZ7AjiwEW9BCSEGL4GuD+LoDjpMf0yMlkj83RCA+E2en8v/BfAQYATI9/vHF4NqAAAAAASUVORK5CYII=',
        bulletBlue: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAAD5SURBVHjadJA7ioRAEIZLERUVVBTMzOcqfYMB472FE+yeYvOBuYGn2HwiExMRfIIKPpCtv3FgWNiCn6K6vq6X8vH9Q6ddWQlLnHHGurMeCLR93+E/HcdJoyiiMAwlVde1qKpKjON44fCmbdt2BRTHMZmmSRxL0HVdMgyD8jxPGX5q67omnueRoii0LAu9G96Qa9s20Tgp+r6nruvItm3i6hLiKjRN06uAAEjzPEsQ/t0syyLf92UngBn/Emih6zodxyEhVVUleFbMMOO9LEuBZf6CgIqiIDDY+sEzXtinQRDIVjCM0jQN5vzCLV93vA3D8GT9e/BfAQYAHzeHwXAWrYgAAAAASUVORK5CYII=',
        bulletRed: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAAEQSURBVHjajFA7bsJAFJxdb2Kbj7TgEokiHQ11DpDKNwC5zi2gSK6Cwg18ilQcwRISRYxXQjZef9Z5ayhIlyeN9n3mzY4e697fcI8VISKE9zom7Ah7W4imru37waTc8PkcbDbrWd3xGJokCTulFlRuWbF+XXEpv56XS7DBAI/RFQWqwwFGqbWoyjLyp1OwtgUulz9EZkGz6nSKhL5eQy/LoM9n8OEQYjzuSQ0tmTwnJoPlCE3yhpq1UmgpfwyHrDxJCcuxinGjdeiORmgcB50xt285h/B9VFpbxZiTx91PkvQePdeF53k3UG57dmY5otZ6T1i0ZbkJggCTyaRXzMh3mqbIi+LT3pJ9v+BfB/8VYAC63YOxQFL24QAAAABJRU5ErkJggg==',
        bulletBlack: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAAEFSURBVHjadJBLioNAEIZLbPCBr4UgbtzPKWbfNwi49hbJIjnCXCEwN/AkA1m5EURFEZ/gm6mSBDKLKfgpqv6vu6pbCIIAnnFC+Sj+rEPUHfVNBVvXlfJV07Sz4zhg2/ZBlWXJ8zznfd9/YHlhy7KcCPI8D2RZBqwP0DRNkCQJoig6I/xg8zz7lmWBIAgwTRO8B/XIq6rKZ2jSCMiyDHRdPwyKuq6h67rXBZxAGIYBCCbjPegg7U0MgaGiKJwamGHbtgMSRREMwzh6RVGEtOM9TVNOj1FV9Q/IGIM4joEY0XXdn3EcRXzZJxk0jnLbtpAkCa1z2/f96/WPl6ZpHqh/P/xXgAEAtcuHCWAIRyUAAAAASUVORK5CYII=',
        bulletArrow: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAADDSURBVHjaYvz//z8DCKTPOrsfSDkAMSMDEpiZZgymmWACf/78cUjzMQbR/0GSIAxkwzXAFf7+/RtMZwWYM8RNPPIfWQwEWGCMX79+MfyAGpAfasMQ0b3vP7Iz4Cb+/PmT4SvQABB++52BoTTaCST2H8NEkMLPPxGeuPX4DVgMq8KvUCe9ePmKYeceUCBgsRrmxodPXzJs3raTITw8nBEkhtXXz58/Z9i6dStDbGwsI7qvGWEBbpI+C2uAn5mZBqYBAgwACrpo1SlpLaMAAAAASUVORK5CYII=',
        inprogress: 'data:image/gif;base64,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'
    };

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
    let tagOrderMap = new Map();
    let titleTagCache = new Map();
    let tooltipTimer = null;
    let tooltipHideTimer = null;
    let currentTooltipLink = null;

    addStyle(`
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
            text-align: left;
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
        
        .sv-gauge {
            padding: 5px;
        }
        
        .sv-gauge table {
            width: 100%;
            height: 15px;
            border: 1px solid #4297d7;
            border-collapse: collapse;
            cursor: help;
            margin: 0;
        }
        
        .sv-gauge td {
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
        
        .taglist {
            flex: 1;
            overflow: auto;
            padding: 2px 5px;
            list-style: none;
            margin: 0;
        }
        
        .taglist ul {
            list-style: none;
            margin: 0;
            padding: 0;
        }
        
        .taglist li {
            padding: 2px 0 2px 15px;
            background-repeat: no-repeat;
            background-position: 0 3px;
            cursor: default;
        }
        
        .taglist li.rightarrow { background-image: url('${IMAGES.bulletArrow}'); }
        .taglist li.pro { background-image: url('${IMAGES.bulletGreen}'); }
        .taglist li.curious { background-image: url('${IMAGES.bulletYellow}'); }
        .taglist li.neutral { background-image: url('${IMAGES.bulletBlue}'); }
        .taglist li.anti { background-image: url('${IMAGES.bulletRed}'); }
        .taglist li.squick { background-image: url('${IMAGES.bulletBlack}'); }
        
        .taglist span.selected {
            font-weight: bold;
        }
        
        .taglist span {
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
        
        #sv-search-results a {
            color: #4297d7;
            text-decoration: none;
        }
        
        #sv-search-results a:hover {
            text-decoration: underline;
            background: transparent;
        }
        
        #sv-search-results a.sv-fd { color: DarkGreen; }
        #sv-search-results a.sv-md { color: GoldenRod; }
        #sv-search-results a.sv-ff { color: DarkRed; }
        #sv-search-results a.sv-mm { color: DarkCyan; }
        #sv-search-results a.sv-mg { color: DarkMagenta; }
        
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
            padding: 3px 10px 3px 20px;
            color: #333;
            text-decoration: none;
            background-repeat: no-repeat;
            background-position: 6px center;
            font-family: Verdana, helvetica, arial, sans-serif;
            font-size: 8pt;
            text-align: left;
        }
        
        #sv-attitude-menu a:hover {
            background-color: #3399ff;
            color: #fff;
        }
        
        #sv-attitude-menu li.separator {
            border-top: 1px solid #ccc;
        }
        
        #sv-attitude-menu a.pro { background-image: url('${IMAGES.bulletGreen}'); }
        #sv-attitude-menu a.curious { background-image: url('${IMAGES.bulletYellow}'); }
        #sv-attitude-menu a.neutral { background-image: url('${IMAGES.bulletBlue}'); }
        #sv-attitude-menu a.anti { background-image: url('${IMAGES.bulletRed}'); }
        #sv-attitude-menu a.squick { background-image: url('${IMAGES.bulletBlack}'); }
        
        .sv-dialog {
            font-family: Verdana, helvetica, arial, sans-serif;
            font-size: 8pt;
            text-align: left;
        }
        
        .sv-dialog .ui-widget-header {
            padding: 3px;
        }
        
        .sv-dialog .blue-box {
            border: 1px solid #4297d7;
            padding: 3px;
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
            background: #fff;
            border: 1px solid #4297d7;
            padding: 0;
        }
        
        .ui-dialog .ui-dialog-titlebar {
            background: #a6c9e2;
            border-bottom: 1px solid #4297d7;
            padding: 5px 10px;
        }
        
        .ui-dialog .ui-dialog-title {
            font-family: Verdana, helvetica, arial, sans-serif;
            font-size: 8pt;
            font-weight: bold;
        }
        
        .ui-dialog .ui-dialog-content {
            background: #fff;
            padding: 10px;
        }
        
        .ui-dialog .ui-dialog-buttonpane {
            background: #e6e6e6;
            border-top: 1px solid #4297d7;
            padding: 5px 10px;
        }
        
        .ui-widget-overlay {
            z-index: 9999998 !important;
            background: #000;
            opacity: 0.3;
        }
        
        #sv-link-tooltip {
            position: fixed;
            display: none;
            max-width: 400px;
            max-height: 400px;
            overflow-y: auto;
            scrollbar-gutter: stable;
            background: #fff;
            border: 1px solid #4297d7;
            padding: 5px;
            z-index: 9999997;
            font-family: Verdana, helvetica, arial, sans-serif;
            font-size: 8pt;
            text-align: left;
            box-shadow: 2px 2px 5px rgba(0,0,0,0.2);
        }
        
        #sv-link-tooltip .sv-gauge {
            padding: 2px 0;
        }
        
        #sv-link-tooltip .sv-gauge table {
            height: 10px;
            border: 1px solid #4297d7;
            border-collapse: collapse;
            margin: 0;
        }
        
        #sv-link-tooltip .sv-tooltip-tags {
            list-style: none;
            margin: 3px 0 0 0;
            padding: 0;
        }
        
        #sv-link-tooltip .sv-tooltip-tags li {
            padding: 1px 0 1px 12px;
            background-repeat: no-repeat;
            background-position: 0 2px;
            background-size: 8px 8px;
            white-space: nowrap;
        }
        
        #sv-link-tooltip .sv-tooltip-tags li.pro { background-image: url('${IMAGES.bulletGreen}'); }
        #sv-link-tooltip .sv-tooltip-tags li.curious { background-image: url('${IMAGES.bulletYellow}'); }
        #sv-link-tooltip .sv-tooltip-tags li.neutral { background-image: url('${IMAGES.bulletBlue}'); }
        #sv-link-tooltip .sv-tooltip-tags li.anti { background-image: url('${IMAGES.bulletRed}'); }
        #sv-link-tooltip .sv-tooltip-tags li.squick { background-image: url('${IMAGES.bulletBlack}'); }
    `);

    // This function should work both as a Tampermonkey script (using
    // the GM_xmlhttpRequest API) and in a Manifest v3
    // webextension. For use in Mv3, it sends messages to a background
    // script which calls fetch() appropriately (since Mv3 content
    // scripts are bound by same-origin requirements).
    function fetchAPI(endpoint, params) {
        const url = `${API_BASE}/${endpoint}?${new URLSearchParams({
            ...params,
            callback: 'jsonp'
        })}`;
        console.log("fetchAPI", url);

        if (typeof GM_xmlhttpRequest !== 'undefined') {
            return new Promise((resolve, reject) => {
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
        } else if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
            return new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({ type: 'sv-fetch', url: url }, response => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else if (response && response.error) {
                        reject(new Error(response.error));
                    } else if (response && response.text) {
                        try {
                            const match = response.text.match(/^[a-zA-Z0-9_]+\((.*)\)$/s);
                            const data = match ? JSON.parse(match[1]) : JSON.parse(response.text);
                            resolve(data);
                        } catch (e) {
                            reject(e);
                        }
                    } else {
                        reject(new Error('No response from background script'));
                    }
                });
            });
        } else {
            throw new Error('No cross-origin request method available');
        }
    }

    function loadOptions() {
        const saved = getValue('options', '');
        if (!saved) {
            console.log("no saved options");
            return;
        }
        
        saved.split(';').forEach(pair => {
            const [key, value] = pair.split('=');
            if (value && value.match(/true|false/i)) {
                options[key] = value.toLowerCase() === 'true';
            }
        });
        console.log("loadOptions:", options);
    }

    function saveOptions() {
        console.log("saveOptions:", options);
        const parts = [];
        for (const key in options) {
            parts.push(`${key}=${options[key]}`);
        }
        setValue('options', parts.join(';'));
    }

    function loadAttitudes() {
        const saved = getValue('attitudes', '');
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
        setValue('attitudes', parts.join(';'));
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
        const cached = getValue('tagHierarchy', null);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                if (parsed.timestamp && (Date.now() - parsed.timestamp) < TAG_CACHE_TTL) {
                    return parsed.data;
                }
            } catch (e) {}
        }
        
        const data = await fetchAPI('GetTagList.php', {});
        setValue('tagHierarchy', JSON.stringify({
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
        return masterTags.clone(true);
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
                .addClass(att.css)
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
        let showNeutral = options.showNeutralInGauge;
        let total = pos + cur + (showNeutral ? neu : 0) + neg + sqk;
        
        if (total === 0) {
            neu = 1;
            total = 1;
            showNeutral = true;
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

    function buildTagOrderMap(data, order) {
        if (!order) order = 0;
        if (data.id) {
            tagOrderMap.set(String(data.id), order);
            order++;
        }
        if (data.children && data.children.tag) {
            data.children.tag.forEach(child => {
                order = buildTagOrderMap(child, order);
            });
        }
        return order;
    }

    function getTagParentPath(tagId) {
        const $span = masterTags.find(`span[tagid="${tagId}"]`);
        if (!$span.length) return [];
        
        const parents = [];
        let $current = $span.parent('li').parent('ul').parent('li');
        
        while ($current.length) {
            const $parentSpan = $current.children('span').first();
            if ($parentSpan.length && $parentSpan.attr('tagid')) {
                parents.unshift($parentSpan.text());
            }
            $current = $current.parent('ul').parent('li');
        }
        
        return parents;
    }

    function getTagInfo(tagId) {
        const $span = masterTags.find(`span[tagid="${tagId}"]`);
        if (!$span.length) return null;
        const $li = $span.parent('li');
        return {
            name: $span.text(),
            attitude: $span.attr('attitude') || 'n',
            css: getAttitudeCSS(tagId, true),
            parentPath: getTagParentPath(tagId)
        };
    }

    function buildTooltipContent(tagIds, chapters, words) {
        let headerHtml = '';
        if (chapters > 0 || words > 0) {
            const parts = [];
            if (chapters > 0) {
                parts.push(chapters === 1 ? '1 chapter' : `${chapters} chapters`);
            }
            if (words > 0) {
                parts.push(formatWordCount(words) + ' words');
            }
            headerHtml = `<div style="text-align: center; padding: 3px 0; border-bottom: 1px solid #ddd; margin-bottom: 3px; font-weight: bold;">${parts.join(' | ')}</div>`;
        }
        
        if (!tagIds || tagIds.length === 0) {
            return headerHtml + '<div style="padding: 5px; color: #666;">No tags assigned</div>';
        }
        
        let pos = 0, cur = 0, neu = 0, neg = 0, sqk = 0;
        const tags = [];
        
        tagIds.forEach(tagId => {
            const info = getTagInfo(tagId);
            if (info) {
                tags.push({ id: tagId, ...info, order: tagOrderMap.get(String(tagId)) || 999999 });
                if (info.css === 'pro') pos++;
                else if (info.css === 'curious') cur++;
                else if (info.css === 'neutral') neu++;
                else if (info.css === 'anti') neg++;
                else if (info.css === 'squick') sqk++;
            }
        });
        
        tags.sort((a, b) => a.order - b.order);
        
        let gaugeHtml = '';
        {
            let showNeutral = options.showNeutralInGauge;
            let total = pos + cur + (showNeutral ? neu : 0) + neg + sqk;
            if (total === 0) { neu = 1; total = 1; showNeutral = true; }
            
            gaugeHtml = '<div class="sv-gauge"><table><tr>' +
                (pos > 0 ? `<td style="width: ${pos * 100 / total}%; background-color: #8BCC8A"></td>` : '') +
                (cur > 0 ? `<td style="width: ${cur * 100 / total}%; background-color: #F2D04A"></td>` : '') +
                (showNeutral && neu > 0 ? `<td style="width: ${neu * 100 / total}%; background-color: #67C0F4"></td>` : '') +
                (neg > 0 ? `<td style="width: ${neg * 100 / total}%; background-color: #F46C67"></td>` : '') +
                (sqk > 0 ? `<td style="width: ${sqk * 100 / total}%; background-color: black"></td>` : '') +
                '</tr></table></div>';
        }
        
        const tagsHtml = tags.map(t => {
            const pathPrefix = t.parentPath.length 
                ? `<small style="color: #888;">${t.parentPath.join(' → ')} → </small>` 
                : '';
            return `<li class="${t.css}">${pathPrefix}${t.name}</li>`;
        }).join('');
        
        return headerHtml + gaugeHtml + `<ul class="sv-tooltip-tags">${tagsHtml}</ul>`;
    }

    function positionTooltip($link) {
        const $tooltip = $('#sv-link-tooltip');
        const linkRect = $link[0].getBoundingClientRect();
        const tooltipWidth = $tooltip.outerWidth();
        const tooltipHeight = $tooltip.outerHeight();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        let left = linkRect.left;
        let top = linkRect.bottom + 5;
        
        if (left + tooltipWidth > viewportWidth - 10) {
            left = viewportWidth - tooltipWidth - 10;
        }
        if (left < 10) left = 10;
        
        if (top + tooltipHeight > viewportHeight - 10) {
            top = linkRect.top - tooltipHeight - 5;
            if (top < 10) top = 10;
        }
        
        $tooltip.css({ left: left + 'px', top: top + 'px' });
    }

    function showLinkTooltip($link, data) {
        const $tooltip = $('#sv-link-tooltip');
        $tooltip.html(buildTooltipContent(data.tagIds, data.chapters, data.words));
        positionTooltip($link);
        $tooltip.show();
    }

    function hideLinkTooltip() {
        $('#sv-link-tooltip').hide();
        currentTooltipLink = null;
    }

    function formatWordCount(words) {
        if (words >= 1000) {
            return Math.round(words / 1000) + 'K';
        }
        return words.toString();
    }

    function parseStoryMetadata(html) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        const table = doc.querySelector('table.index#index');
        if (table) {
            const rows = table.querySelectorAll('tr');
            let chapters = 0;
            let totalWords = 0;
            
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells.length >= 2) {
                    const wordText = cells[1].textContent.trim();
                    const wordMatch = wordText.match(/(\d[\d,]*)\s*words?/i);
                    if (wordMatch) {
                        chapters++;
                        totalWords += parseInt(wordMatch[1].replace(/,/g, ''), 10);
                    }
                }
            });
            
            return { chapters, words: totalWords };
        }
        
        const chapterDiv = doc.querySelector('div.chapter');
        if (chapterDiv) {
            const text = chapterDiv.textContent;
            const wordMatch = text.match(/\((\d[\d,]*)\s*words?\)/i);
            if (wordMatch) {
                return { chapters: 1, words: parseInt(wordMatch[1].replace(/,/g, ''), 10) };
            }
        }
        
        return { chapters: 0, words: 0 };
    }

    async function fetchStoryMetadata(titleUrl) {
        const url = `https://mcstories.com/${titleUrl}/`;
        
        return new Promise((resolve, reject) => {
            if (typeof GM_xmlhttpRequest !== 'undefined') {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: url,
                    onload: (response) => {
                        try {
                            const metadata = parseStoryMetadata(response.responseText);
                            resolve(metadata);
                        } catch (e) {
                            reject(e);
                        }
                    },
                    onerror: (error) => reject(error)
                });
            } else {
                fetch(url)
                    .then(r => r.text())
                    .then(html => {
                        try {
                            const metadata = parseStoryMetadata(html);
                            resolve(metadata);
                        } catch (e) {
                            reject(e);
                        }
                    })
                    .catch(reject);
            }
        });
    }

    async function fetchTitleTagsForTooltip(titleUrl) {
        const cached = titleTagCache.get(titleUrl);
        if (cached && (Date.now() - cached.timestamp) < TAG_CACHE_TTL) {
            return { tagIds: cached.tagIds, chapters: cached.chapters, words: cached.words };
        }
        
        try {
            const [tagData, metadata] = await Promise.all([
                fetchAPI('GetTitleTags.php', { titleurl: titleUrl }),
                fetchStoryMetadata(titleUrl)
            ]);
            
            const tagIds = tagData.TitleTags || [];
            const result = {
                tagIds: tagIds,
                chapters: metadata.chapters,
                words: metadata.words,
                timestamp: Date.now()
            };
            
            titleTagCache.set(titleUrl, result);
            return result;
        } catch (e) {
            console.error('Failed to fetch title data for tooltip:', e);
            return null;
        }
    }

    function isStoryLink(href) {
        if (!href) return false;
        try {
            const resolved = new URL(href, window.location.origin);
            const match = resolved.pathname.match(/^\/([^/]+)(?:\/(?:index\.html?)?)?$/);
            return match ? match[1] : null;
        } catch (e) {
            return null;
        }
    }

    function setupLinkTooltips() {
        const $tooltip = $('<div id="sv-link-tooltip"></div>');
        $('body').append($tooltip);
        
        $tooltip.on('mouseenter', () => {
            if (tooltipHideTimer) {
                clearTimeout(tooltipHideTimer);
                tooltipHideTimer = null;
            }
        }).on('mouseleave', () => {
            hideLinkTooltip();
        });
        
        $(document).on('mouseenter', 'a[href]', function(e) {
            const $link = $(this);
            const href = $link.attr('href');
            const titleUrl = isStoryLink(href);
            
            if (!titleUrl) return;
            if (currentPage && currentPage.titleUrl === titleUrl) return;
            
            if (tooltipTimer) clearTimeout(tooltipTimer);
            if (tooltipHideTimer) {
                clearTimeout(tooltipHideTimer);
                tooltipHideTimer = null;
            }
            
            currentTooltipLink = $link;
            
            tooltipTimer = setTimeout(async () => {
                if (currentTooltipLink !== $link) return;
                
                const data = await fetchTitleTagsForTooltip(titleUrl);
                if (data && currentTooltipLink === $link) {
                    showLinkTooltip($link, data);
                }
            }, 300);
        });
        
        $(document).on('mouseleave', 'a[href]', function(e) {
            const $link = $(this);
            const href = $link.attr('href');
            if (!isStoryLink(href)) return;
            
            if (tooltipTimer) {
                clearTimeout(tooltipTimer);
                tooltipTimer = null;
            }
            
            tooltipHideTimer = setTimeout(() => {
                if (!$tooltip.is(':hover')) {
                    hideLinkTooltip();
                }
            }, 100);
        });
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
        
        $('#sv-tab-title-header').removeClass('hidden');
        setTabHeader('title', 'Tags');

        $('#sv-title-loading').hide();
        $('#sv-title-tags').show();
    }

    function displayChapterTags(data) {
        const $gauge = $('#sv-chapter-gauge table');
        const $list = $('#sv-chapter-tags');
        
        preferenceGaugeReset($gauge);
        resetTags($list, false, false);
        
        const tagIds = data.ChapterTags || [];
        const titleTags = data.TitleTags || [];
        
        if (titleTags.length === 0) {
            $('#sv-tab-title-header').addClass('hidden');
            setTabHeader('chapter', 'Tags');
        } else {
            $('#sv-tab-title-header').removeClass('hidden');
            setTabHeader('title', 'Title Tags');
            setTabHeader('chapter', 'Chapter Tags');
        }
        
        if (tagIds.length === 0) {
            $('#sv-chapter-loading').hide();
            $('#sv-chapter-notfound').show();
            
            if (titleTags.length > 0) {
                showTab('title');
                displayTitleTags(titleTags);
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
        
        if (titleTags.length > 0) {
            displayTitleTags(titleTags);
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
            console.log("chapter data", data);
            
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

    function setTabHeader(tabId, text) {
        $(`#sv-tab-${tabId}-header`).text(text);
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
            
            sessionStorage.setItem('svSearchState', JSON.stringify({
                tagIds: tagIds,
                tagNames: tagNames,
                results: data.Titles || []
            }));
        } catch (e) {
            console.error('Search failed:', e);
            $('#sv-search-results').html('<p style="padding: 10px;">Search failed. Please try again.</p>');
        }

	$('#sv-tab-search-header').removeClass('hidden');
        $('#sv-search-loading').hide();
        $('#sv-search-results').show();
    }

    async function fetchClassesForTitles(titleIds) {
        const CHUNK_SIZE = 50;
        const classes = {};
        
        const chunks = [];
        for (let i = 0; i < titleIds.length; i += CHUNK_SIZE) {
            chunks.push(titleIds.slice(i, i + CHUNK_SIZE));
        }
        
        await Promise.all(chunks.map(async (chunk) => {
            try {
                const classData = await fetchAPI('ClassesForTitles.php', {
                    ids: chunk.join(',')
                });
                if (classData.Classes) {
                    classData.Classes.forEach(item => {
                        const [url, cls] = item.split('%%');
                        classes[url] = cls;
                    });
                }
            } catch (e) {
                console.error('Failed to load title classes for chunk:', e);
            }
        }));
        
        return classes;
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
            const nameCell = $('<td>').attr('title', titleName);

            // we prefix the title classes with sv-, so that they
            // don't share names and hence styles with the parent page
            // classes
            const nameLink = $('<a>')
                .attr('href', `/${titleUrl}/`)
                .attr('url', titleUrl)
                .addClass(titleClass ? `sv-${titleClass}` : '')
                .text(displayTitle);
            
            nameCell.append(nameLink);
            row.append(nameCell);
            
            if (showPercent) {
                row.append(`<td style="vertical-align: top; text-align: right">${matchPercent}%</td>`);
            }
            
            table.append(row);
        });
        
        $results.append(table);

        // TODO: unclear if this is actually needed; it may be
        // redundant with the class data already in the search results
        if (titleIds.length > 0) {
            const classes = await fetchClassesForTitles(titleIds);
            for (const [url, cls] of Object.entries(classes)) {
                $(`a[url="${url}"]`).addClass(`sv-${cls}`);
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
                                    <label><input type="checkbox" id="filter-pro" checked> <img src="${IMAGES.bulletGreen}" style="width: 10px; height: 10px;"></label>
                                    <label><input type="checkbox" id="filter-curious" checked> <img src="${IMAGES.bulletYellow}" style="width: 10px; height: 10px;"></label>
                                    <label><input type="checkbox" id="filter-neutral" checked> <img src="${IMAGES.bulletBlue}" style="width: 10px; height: 10px;"></label>
                                    <label><input type="checkbox" id="filter-anti" checked> <img src="${IMAGES.bulletRed}" style="width: 10px; height: 10px;"></label>
                                    <label><input type="checkbox" id="filter-squick" checked> <img src="${IMAGES.bulletBlack}" style="width: 10px; height: 10px;"></label>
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
                    <img id="sv-btn-search" src="${IMAGES.searchOnTags}" title="Search by Tags" style="width: 16px; height: 16px;">
                    <img id="sv-btn-settings" src="${IMAGES.settings}" title="Settings" style="width: 16px; height: 16px;">
                    <img id="sv-btn-help" src="${IMAGES.help}" title="Help" style="width: 16px; height: 16px;">
                </div>
                <div id="sv-content">
                    <div id="sv-splash">
                        <div style="font-size: 14pt; font-weight: bold; color: #4297d7; margin-bottom: 10px;">Svengali</div>
                        <div style="color: #666;">Tag display for MCStories</div>
                        <div style="margin-top: 20px;">Right-click on tags to set your preferences.</div>
                    </div>
                    <div id="sv-tabs">
                        <div id="sv-tab-headers">
                            <div id="sv-tab-title-header" class="sv-tab-header hidden">Title tags</div>
                            <div id="sv-tab-chapter-header" class="sv-tab-header">Chapter tags</div>
                            <div id="sv-tab-search-header" class="sv-tab-header hidden">Search</div>
                        </div>
                        <div id="sv-tab-title" class="sv-tab-content">
                            <div id="sv-title-gauge" class="sv-gauge">
                                <table></table>
                            </div>
                            <div class="sv-tag-toolbar">
                                <span></span>
                            </div>
                            <div class="sv-loading" id="sv-title-loading" style="display: none;">
                                <img src="${IMAGES.inprogress}" alt="Loading...">
                            </div>
                            <div class="sv-not-found" id="sv-title-notfound" style="display: none;">
                                No tags assigned
                            </div>
                            <div class="taglist" id="sv-title-tags" style="display: none;"></div>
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
                                <img src="${IMAGES.inprogress}" alt="Loading...">
                            </div>
                            <div class="sv-not-found" id="sv-chapter-notfound" style="display: none;">
                                No tags assigned
                            </div>
                            <div class="taglist" id="sv-chapter-tags" style="display: none;"></div>
                        </div>
                        <div id="sv-tab-search" class="sv-tab-content">
                            <div id="sv-search-criteria"></div>
                            <div class="sv-loading" id="sv-search-loading" style="display: none;">
                                <img src="${IMAGES.inprogress}" alt="Searching...">
                            </div>
                            <div id="sv-search-results"></div>
                        </div>
                    </div>
                </div>
            </div>
        `);
        
        const handle = $(`
            <div id="sv-handle">
                <img id="sv-handle-icon" src="${IMAGES.collapseRight}" style="width: 10px; height: 10px;">
            </div>
        `);
        
        const attitudeMenu = $('<ul id="sv-attitude-menu"></ul>');
        
        $('body').append(panel);
        $('body').append(handle);
        $('body').append(attitudeMenu);
        
        handle.on('click', () => {
            panel.toggleClass('hidden');
            handle.css('right', panel.hasClass('hidden') ? '0' : `${PANEL_WIDTH}px`);
            const newSrc = panel.hasClass('hidden') ? IMAGES.expandLeft : IMAGES.collapseRight;
            $('#sv-handle-icon').attr('src', newSrc);
        });
        
        $('#sv-btn-search').on('click', openSearchDialog);
        $('#sv-btn-settings').on('click', openOptionsDialog);
        $('#sv-btn-help').on('click', () => {
            window.open('https://www.gregariousfrog.com/svengali/help.html', '_blank');
        });
        
        $('#sv-tab-title-header').on('click', () => showTab('title'));
        $('#sv-tab-chapter-header').on('click', () => showTab('chapter'));
        $('#sv-tab-search-header').on('click', () => showTab('search'));
        
        $('#sv-chapter-assigned-only').on('change', function() {
            toggleTagView(this.checked, $('#sv-chapter-tags'));
        });
        
        return panel;
    }

    function restoreSearchState() {
        const saved = sessionStorage.getItem('svSearchState');
        if (!saved) return false;
        
        try {
            const state = JSON.parse(saved);
            if (state.tagIds && state.results) {
                $('#sv-tab-search-header').removeClass('hidden');
                showTab('search');
                $('#sv-search-criteria').html(
                    `<span class="flatlink" title="${state.tagNames}">Tag Search</span>`
                );
                displaySearchResults(state.results, true);
                return true;
            }
        } catch (e) {
            sessionStorage.removeItem('svSearchState');
        }
        return false;
    }

    async function init() {
        if (document.getElementById('sv-panel')) {
            console.log('Svengali already initialized, skipping');
            return;
        }
        
        loadOptions();
        loadAttitudes();
        
        createPanel();
        createSearchDialog();
        createOptionsDialog();
        
        preferenceGaugeReset($('#sv-title-gauge table'));
        preferenceGaugeReset($('#sv-chapter-gauge table'));
        
        try {
            const tagData = await loadTagHierarchy();
            console.log(tagData);
            createMasterTags(tagData);
            buildTagOrderMap(tagData);
            setupLinkTooltips();
            
            $('#sv-title-tags').html(cloneMasterTags());
            $('#sv-chapter-tags').html(cloneMasterTags());
        } catch (e) {
            console.error('Failed to load tag hierarchy:', e);
        }
        
        currentPage = parseCurrentPage();
        
        const hasSearchState = restoreSearchState();
        
        if (currentPage.type === 'whatsnew' || currentPage.type === 'unknown') {
            if (hasSearchState) {
                $('#sv-splash').hide();
                $('#sv-tabs').addClass('visible');
            } else {
                $('#sv-splash').show();
                $('#sv-tabs').removeClass('visible');
            }
            return;
        }
        
        $('#sv-splash').hide();
        $('#sv-tabs').addClass('visible');
        
        if (currentPage.type === 'chapter') {
            $('#sv-tab-chapter-header').removeClass('hidden');
            showTab('chapter');
            loadChapterTags();
        } else {
            $('#sv-tab-chapter-header').addClass('hidden');
            setTabHeader('title', 'Tags');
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
