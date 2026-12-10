/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7b16fee0'], (function (workbox) { 'use strict';

  self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });

  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "51845c18b61e7f520737cc573093a424"
  }, {
    "url": "pwa-512x512.png",
    "revision": "3e73ccf44fe279da1e0b9a326b4ac234"
  }, {
    "url": "pwa-192x192.png",
    "revision": "621eba01975e1925a57bcd5f31b0b890"
  }, {
    "url": "manifest.webmanifest",
    "revision": "cdb59dec7122fc1a09f8423fe8b36bae"
  }, {
    "url": "index.html",
    "revision": "2ec3598bf882523d4bdfb2e8c55573ba"
  }, {
    "url": "icon.svg",
    "revision": "8f7565d857b363fd5c439ac2069313fe"
  }, {
    "url": "favicon.ico",
    "revision": "c46620581057fc6c3aaa303bf385e9a4"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8b30c7d097acd26761169078bcae9eea"
  }, {
    "url": "src/assets/images/xedo_app_icon_1795875072330.jpg",
    "revision": "cbc81b23358eeeb78999017958c8eda7"
  }, {
    "url": "src/assets/images/video_studio_session_1795875075410.jpg",
    "revision": "9f5844d63b52be936d61399cf51a68fe"
  }, {
    "url": "src/assets/images/album_velvet_horizon_1795875073873.jpg",
    "revision": "83906375d8ffac86dfb0d4627ddf5c4a"
  }, {
    "url": "src/assets/images/album_nocturne_echoes_1795875072423.jpg",
    "revision": "4195c238470f685e1e879bc4056232bb"
  }, {
    "url": "src/assets/images/album_monolith_dub_1795875074817.jpg",
    "revision": "d8479f16d9a7a98474e4111efbf698c9"
  }, {
    "url": "src/assets/images/album_analog_pulse_1795875074373.jpg",
    "revision": "b612303f29e3231af37e83e6508c63bf"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-bX3rtzEo.js",
    "revision": null
  }, {
    "url": "assets/sun-Dc8_8wo0.js",
    "revision": null
  }, {
    "url": "assets/rotate-ccw-Ow7kEoUR.js",
    "revision": null
  }, {
    "url": "assets/index-CFlGPz3q.js",
    "revision": null
  }, {
    "url": "assets/index-1dQPDrwA.css",
    "revision": null
  }, {
    "url": "assets/arrow-up-BSFyiD4j.js",
    "revision": null
  }, {
    "url": "assets/VideoLibraryView-CQypmzNF.js",
    "revision": null
  }, {
    "url": "assets/SleepTimerView-nsjJWqz4.js",
    "revision": null
  }, {
    "url": "assets/SettingsAndAboutView-ZSkjNecw.js",
    "revision": null
  }, {
    "url": "assets/SearchView-DDlQr0SC.js",
    "revision": null
  }, {
    "url": "assets/QueueSheet-CcRCURNf.js",
    "revision": null
  }, {
    "url": "assets/PureAudioView-CGZ7obZw.js",
    "revision": null
  }, {
    "url": "assets/PlaylistsView-lkf8DXgO.js",
    "revision": null
  }, {
    "url": "assets/EqualizerView-lAaEQMbH.js",
    "revision": null
  }, {
    "url": "assets/CppEnginePanel-P4WqAfdZ.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8b30c7d097acd26761169078bcae9eea"
  }, {
    "url": "favicon.ico",
    "revision": "c46620581057fc6c3aaa303bf385e9a4"
  }, {
    "url": "icon.svg",
    "revision": "8f7565d857b363fd5c439ac2069313fe"
  }, {
    "url": "manifest.webmanifest",
    "revision": "cdb59dec7122fc1a09f8423fe8b36bae"
  }, {
    "url": "pwa-192x192.png",
    "revision": "621eba01975e1925a57bcd5f31b0b890"
  }, {
    "url": "pwa-512x512.png",
    "revision": "3e73ccf44fe279da1e0b9a326b4ac234"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "51845c18b61e7f520737cc573093a424"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
