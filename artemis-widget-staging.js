(function () {
  'use strict';

  var SCRIPT_SRC = 'https://agents-staging.kore.ai/api/sdk/embed/script';
  var WIDGET_TAG = 'agent-widget';
  var WIDGET_ATTRS = {
    'project-id': '01a22ca3-4d28-7521-8618-772241f7e828',
    'api-key': 'pk_01ea88de6545d83342221ebc0ad2030d8bcf22e9d5faa500',
    'endpoint': 'https://agents-staging.kore.ai',
    'channel-id': '01a27950-604b-7f88-b17a-5a73acb64c50',
    'client-session-identifier': 'true',
    'chat-enabled': 'true',
    'voice-enabled': 'false',
    'mode': 'chat',
    'position': 'bottom-right',
    'placeholder': 'Ask a question'
  };

  var INSTALL_MARKER = '__artemisStagingWidgetInstallerLoaded';
  if (window[INSTALL_MARKER]) return;
  window[INSTALL_MARKER] = true;

  function mountWidget() {
    if (document.querySelector(WIDGET_TAG)) return;

    var widget = document.createElement(WIDGET_TAG);
    Object.keys(WIDGET_ATTRS).forEach(function (name) {
      widget.setAttribute(name, WIDGET_ATTRS[name]);
    });
    document.body.appendChild(widget);
  }

  function loadSdk() {
    if (window.customElements && window.customElements.get(WIDGET_TAG)) {
      mountWidget();
      return;
    }

    var existingScript = document.querySelector('script[src="' + SCRIPT_SRC + '"]');
    if (existingScript) {
      existingScript.addEventListener('load', mountWidget, { once: true });
      return;
    }

    var script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.defer = true;
    script.onload = mountWidget;
    script.onerror = function () {
      window[INSTALL_MARKER] = false;
      console.error('Unable to load the Kore.ai Web SDK.');
    };
    document.head.appendChild(script);
  }

  function start() {
    if (!document.body) return;
    loadSdk();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
