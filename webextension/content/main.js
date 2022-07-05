/* global $, browser */

let ext_images = {
    "collapse_right": browser.runtime.getURL("images/collapse_right.png"),
    "expand_left": browser.runtime.getURL("images/expand_left.png"),
};

// This is a global object that takes ownership of a set of element
// IDs and tests for them to ensure only one exists.
function SidePanel() {
    if ($('#flextop').length) {
        // ensure we don't add a second sidebar if it's called again somehow
        return null;
    }
    function setup_panel(start_open = true) {
        $('body').wrapInner(`<div id="flexmain"></div>`);
        let $main = $('#flexmain');
        $main.wrap(`<div id="flextop"></div>`);
        let $flex_cont = $('#flextop');
        $flex_cont.css({ "display": "flex", "flex-direction": "row" });
        $main.css("flex-grow", "1");
        let $toggle_open = $(`<div id="toggle_open"><div id="fixed_toggle_open"><img src="${ext_images['expand_left']}"/></div></div>`);
        $toggle_open.css({
            // "width": "10px",
            "flex-grow": "0"
        });
        if (start_open) {
            $toggle_open.css("display", "none");
        }
        $flex_cont.append($toggle_open);
        $('#fixed_toggle_open').css({
            "background": "#a6c9e2", "border": "1px solid #4297d7",
            "position": "fixed",
            "top": "0",
            "right": "0",
            "bottom": "0",
            "padding-top": "5px",
            "cursor": "pointer",
        });
        let $sidebar = $(`<div id="flexsidebar"><div id="fixedsidebar"></div></div>`);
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
        let $fsb = $('#fixedsidebar');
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
        $fsb.append(`<div id="toggle_closed"><img src="${ext_images['collapse_right']}"/></div>`);
        $fsb.append(`<div id="sidebar_content"><h1>Sidebar!</h1></div>`);
        $('#toggle_closed').css({
            "background": "#a6c9e2", "border": "1px solid #4297d7",
            "padding-top": "5px",
            "height": "100%",
            "flex-grow": "0",
            "cursor": "pointer",
        });
        $('#sidebar_content').css({
            "margin": "5px",
            "flex-grow": "1",
        });
    }

    let rv = {
        is_open: false,

        init: function (start_open = true) {
            this.is_open = start_open;
            setup_panel(start_open);
            $('#fixed_toggle_open').click(() => { this.open(); });
            $('#toggle_closed').click(() => { this.close(); });
        },

        open: function () {
            if (this.is_open) {
                return;
            }

            $('#flexsidebar').css('display', '');
            $('#toggle_open').css('display', 'none');
            this.is_open = true;
        },

        close: function () {
            if (!this.is_open) {
                return;
            }

            $('#flexsidebar').css('display', 'none');
            $('#toggle_open').css('display', '');
            this.is_open = false;
        }
    };

    return rv;
}

$(function () {
    console.log("content script entry point");
    let url = window.location.href;
    let panel = SidePanel();
    panel.init();
});
