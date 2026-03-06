/* global $, browser */

let ext_images = {
    "collapse_right": browser.runtime.getURL("images/collapse_right.png"),
    "expand_left": browser.runtime.getURL("images/expand_left.png"),
    "bookmark": browser.runtime.getURL("images/bookmark.png"),
    "searchontags": browser.runtime.getURL("images/searchontags.png"),
    "textsearch": browser.runtime.getURL("images/textsearch.png"),
    "titlesilike": browser.runtime.getURL("images/titlesilike.png"),
    "settings": browser.runtime.getURL("images/settings.png"),
    "help": browser.runtime.getURL("images/help.png"),
};

// This is a global object that takes ownership of a set of element
// IDs and tests for them to ensure only one exists.
function SidePanel() {
    if ($('#flextop').length) {
        // ensure we don't add a second sidebar if it's called again somehow
        return null;
    }
    function setup_panel(start_open = true) {
        $('body').wrapInner(`<div id="svg_flexmain"></div>`);
        let $main = $('#svg_flexmain');
        $main.wrap(`<div id="svg_flextop"></div>`);
        let $flex_cont = $('#svg_flextop');
        $flex_cont.css({ "display": "flex", "flex-direction": "row" });
        $main.css("flex-grow", "1");
        let $toggle_open = $(`<div id="svg_toggle_open"><div id="svg_fixed_toggle_open"><img src="${ext_images['expand_left']}"/></div></div>`);
        $toggle_open.css({
            // "width": "10px",
            "flex-grow": "0"
        });
        if (start_open) {
            $toggle_open.css("display", "none");
        }
        $flex_cont.append($toggle_open);
        $('#svg_fixed_toggle_open').css({
            "background": "#a6c9e2", "border": "1px solid #4297d7",
            "position": "fixed",
            "top": "0",
            "right": "0",
            "bottom": "0",
            "padding-top": "5px",
            "cursor": "pointer",
        });
        let $sidebar = $(`<div id="svg_flexsidebar"><div id="svg_fixedsidebar"></div></div>`);
        $sidebar.css({
            "width": "20%",
            // TODO how to handle this?
            "min-width": "250px",
            "flex-grow": "0",
        });
        if (!start_open) {
            $sidebar.css("display", "none");
        }
        $flex_cont.append($sidebar);
        let $fsb = $('#svg_fixedsidebar');
        $fsb.css({
            "background": "#fff",
            // "border": "1px solid black",
            "position": "fixed",
            "top": "0", "right": "0px", "bottom": "0px",
            "width": "100%", "max-width": "20%",
            "min-width": "250px",
            "display": "flex",
            "flex-direction": "row"
        });
        $fsb.append(`<div id="svg_toggle_closed"><img src="${ext_images['collapse_right']}"/></div>`);
        $fsb.append(`<div id="svg_sidebar_content"></div>`);
        $('#svg_toggle_closed').css({
            "background": "#a6c9e2", "border": "1px solid #4297d7",
            "padding-top": "5px",
            "height": "100%",
            "flex-grow": "0",
            "cursor": "pointer",
        });
        $('#svg_sidebar_content').css({
            "flex-grow": "1",
        });
    }

    function setup_interface($content) {
        $content.css({
            "display": "flex",
            "flex-direction": "column",
        });
        $('head').append(`<style>
.svg_toolbarbutton {
  margin: 3px;
  flex-grow: 0;
  cursor: pointer;
}

.svg_toolbar_spacer {
  flex-grow: 1;
}
</style>`);
        $content.append(`<div id="svg_toolbar">
  <img class="svg_toolbarbutton" id="svg_bookmark" src="${ext_images['bookmark']}" />
  <img class="svg_toolbarbutton" id="svg_tagsearch" src="${ext_images['searchontags']}" />
  <img class="svg_toolbarbutton" id="svg_textsearch" src="${ext_images['textsearch']}" />
  <img class="svg_toolbarbutton" id="svg_titlesilike" src="${ext_images['titlesilike']}" />
  <span class="svg_toolbar_spacer"></span>
  <img class="svg_toolbarbutton" id="svg_settings" src="${ext_images['settings']}" />
  <img class="svg_toolbarbutton" id="svg_help" src="${ext_images['help']}" />
</div>`);
        let $toolbar = $('#svg_toolbar');
        $toolbar.css({
            "display": "flex",
            "flex-direction": "row",
            "border": "1px solid #4297d7",
            "margin": "0px",
        });
    }

    let rv = {
        is_open: false,

        init: function (start_open = true) {
            this.is_open = start_open;
            setup_panel(start_open);
            setup_interface(this.content_wrapper());
            $('#svg_fixed_toggle_open').click(() => { this.open(); });
            $('#svg_toggle_closed').click(() => { this.close(); });
        },

        open: function () {
            if (this.is_open) {
                return;
            }

            $('#svg_flexsidebar').css('display', '');
            $('#svg_toggle_open').css('display', 'none');
            this.is_open = true;
        },

        close: function () {
            if (!this.is_open) {
                return;
            }

            $('#svg_flexsidebar').css('display', 'none');
            $('#svg_toggle_open').css('display', '');
            this.is_open = false;
        },

        content_wrapper: function () {
            return $('#svg_sidebar_content');
        },
    };

    return rv;
}

$(function () {
    console.log("content script entry point");
    let url = window.location.href;
    let panel = SidePanel();
    panel.init();
});
