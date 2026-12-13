/* @vkontakte/vk-bridge 3.1.0 • https://github.com/VKCOM/vk-bridge/packages/core/src/ • compiled core without QA logger
MIT License


Copyright (c) 2017-present, V Kontakte, LLC.


Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:


The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.


THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
(()=>{
function createInstanceId() {
    const allNumbersAndLetters = 36;
    const positionAfterZeroAnDot = 2;
    const keyLength = 3;
    return Math.random().toString(allNumbersAndLetters).substring(positionAfterZeroAnDot, positionAfterZeroAnDot + keyLength);
}

function createCounter() {
    return {
        current: 0,
        next () {
            return ++this.current;
        }
    };
}
function createRequestResolver(instanceId) {
    const counter = createCounter();
    const promiseControllers = {};
    return {
        add (controller, customId) {
            const id = customId != null ? customId : `${counter.next()}_${instanceId}`;
            promiseControllers[id] = controller;
            return id;
        },
        resolve (requestId, data, isSuccess) {
            const requestPromise = promiseControllers[requestId];
            if (requestPromise) {
                if (isSuccess(data)) {
                    requestPromise.resolve(data);
                } else {
                    requestPromise.reject(data);
                }
                promiseControllers[requestId] = null;
            }
        }
    };
}
function promisifySend(sendEvent, subscribe, instanceId, onSend) {
    const requestResolver = createRequestResolver(instanceId);
    subscribe((event)=>{
        if (!event.detail?.data || typeof event.detail.data !== 'object') {
            return;
        }
        if ('request_id' in event.detail.data) {
            const { request_id: requestId, ...data } = event.detail.data;
            if (requestId) {
                requestResolver.resolve(requestId, data, (data)=>!('error_type' in data));
            }
        }
    });
    return function promisifiedSend(method, props = {}) {
        return new Promise((resolve, reject)=>{
            const requestId = requestResolver.add({
                resolve,
                reject
            }, props.request_id);
            const finalProps = {
                ...props,
                request_id: requestId
            };
            onSend?.(method, finalProps);
            sendEvent(method, finalProps);
        });
    };
}



const IS_CLIENT_SIDE = typeof window !== 'undefined';
const IS_ANDROID_WEBVIEW = Boolean(IS_CLIENT_SIDE && window.AndroidBridge);
const IS_IOS_WEBVIEW = Boolean(IS_CLIENT_SIDE && window.webkit?.messageHandlers?.VKWebAppClose);
const IS_REACT_NATIVE_WEBVIEW = Boolean(IS_CLIENT_SIDE && window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function');
const IS_WEB = IS_CLIENT_SIDE && !IS_ANDROID_WEBVIEW && !IS_IOS_WEBVIEW;
const IS_MVK = IS_WEB && /(^\?|&)vk_platform=mobile_web(&|$)/.test(location.search);
const IS_DESKTOP_VK = IS_WEB && !IS_MVK;
const EVENT_TYPE = IS_WEB ? 'message' : 'VKWebAppEvent';
const DESKTOP_METHODS = [
    'VKWebAppInit',
    'VKWebAppGetCommunityAuthToken',
    'VKWebAppAddToCommunity',
    'VKWebAppAddToHomeScreenInfo',
    'VKWebAppClose',
    'VKWebAppCopyText',
    'VKWebAppCreateHash',
    'VKWebAppGetUserInfo',
    'VKWebAppSetLocation',
    'VKWebAppSendToClient',
    'VKWebAppGetClientVersion',
    'VKWebAppGetPhoneNumber',
    'VKWebAppGetEmail',
    'VKWebAppGetGroupInfo',
    'VKWebAppGetGeodata',
    'VKWebAppGetCommunityToken',
    'VKWebAppGetConfig',
    'VKWebAppGetLaunchParams',
    'VKWebAppSetTitle',
    'VKWebAppGetAuthToken',
    'VKWebAppCallAPIMethod',
    'VKWebAppJoinGroup',
    'VKWebAppLeaveGroup',
    'VKWebAppAllowMessagesFromGroup',
    'VKWebAppDenyNotifications',
    'VKWebAppAllowNotifications',
    'VKWebAppOpenPayForm',
    'VKWebAppOpenApp',
    'VKWebAppShare',
    'VKWebAppShowWallPostBox',
    'VKWebAppScroll',
    'VKWebAppShowOrderBox',
    'VKWebAppShowLeaderBoardBox',
    'VKWebAppShowInviteBox',
    'VKWebAppShowRequestBox',
    'VKWebAppAddToFavorites',
    'VKWebAppShowStoryBox',
    'VKWebAppStorageGet',
    'VKWebAppStorageGetKeys',
    'VKWebAppStorageSet',
    'VKWebAppFlashGetInfo',
    'VKWebAppSubscribeStoryApp',
    'VKWebAppOpenWallPost',
    'VKWebAppCheckAllowedScopes',
    'VKWebAppCheckBannerAd',
    'VKWebAppHideBannerAd',
    'VKWebAppShowBannerAd',
    'VKWebAppCheckNativeAds',
    'VKWebAppShowNativeAds',
    'VKWebAppRetargetingPixel',
    'VKWebAppConversionHit',
    'VKWebAppShowSubscriptionBox',
    'VKWebAppCheckSurvey',
    'VKWebAppShowSurvey',
    'VKWebAppScrollTop',
    'VKWebAppScrollTopStart',
    'VKWebAppScrollTopStop',
    'VKWebAppShowSlidesSheet',
    'VKWebAppTranslate',
    'VKWebAppRecommend',
    'VKWebAppAddToProfile',
    'VKWebAppGetFriends',
    ...IS_DESKTOP_VK ? [
        'VKWebAppResizeWindow',
        'VKWebAppAddToMenu',
        'VKWebAppShowInstallPushBox',
        'VKWebAppShowCommunityWidgetPreviewBox',
        'VKWebAppCallStart',
        'VKWebAppCallJoin',
        'VKWebAppCallGetStatus'
    ] : [
        'VKWebAppShowImages'
    ]
];
let supportedHandlers;
const androidBridge = IS_CLIENT_SIDE ? window.AndroidBridge : undefined;
const iosBridge = IS_IOS_WEBVIEW ? window.webkit.messageHandlers : undefined;
const webBridge = IS_WEB ? parent : undefined;
function createVKBridge(version) {
    let webFrameId;
    const subscribers = [];
    const instanceId = createInstanceId();
    function send(method, props) {
        if (androidBridge?.[method]) {
            androidBridge[method](JSON.stringify(props));
        } else if (iosBridge?.[method] && typeof iosBridge[method].postMessage === 'function') {
            iosBridge[method].postMessage?.(props);
        } else if (IS_REACT_NATIVE_WEBVIEW) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
                handler: method,
                params: props
            }));
        } else if (webBridge && typeof webBridge.postMessage === 'function') {
            webBridge.postMessage({
                handler: method,
                params: props,
                type: 'vk-connect',
                webFrameId,
                connectVersion: version
            }, '*');
        }
    }
    function subscribe(listener) {
        subscribers.push(listener);
    }
    function unsubscribe(listener) {
        const index = subscribers.indexOf(listener);
        if (index > -1) {
            subscribers.splice(index, 1);
        }
    }
    function supportsInner(method) {
        if (IS_ANDROID_WEBVIEW) {
            return !!(androidBridge && typeof androidBridge[method] === 'function');
        } else if (IS_IOS_WEBVIEW) {
            return !!(iosBridge?.[method] && typeof iosBridge[method].postMessage === 'function');
        } else if (IS_WEB) {
            return DESKTOP_METHODS.includes(method);
        }
        return false;
    }
    function supports(method) {
        console.warn('bridge.supports method is deprecated. Use bridge.supportsAsync instead.');
        return supportsInner(method);
    }
    function isWebView() {
        return IS_IOS_WEBVIEW || IS_ANDROID_WEBVIEW;
    }
    function isIframe() {
        return IS_WEB && window.parent !== window;
    }
    function isEmbedded() {
        return isWebView() || isIframe();
    }
    function isStandalone() {
        return !isEmbedded();
    }
    function handleEvent(event) {
        if (IS_IOS_WEBVIEW || IS_ANDROID_WEBVIEW) {
            return [
                ...subscribers
            ].map((fn)=>fn.call(null, event));
        }
        let bridgeEventData = event?.data;
        if (!IS_WEB || !bridgeEventData) {
            return;
        }
        if (IS_REACT_NATIVE_WEBVIEW && typeof bridgeEventData === 'string') {
            try {
                bridgeEventData = JSON.parse(bridgeEventData);
            } catch  {}
        }
        const { type, data, frameId } = bridgeEventData;
        if (!type) {
            return;
        }
        if (type === 'VKWebAppSettings') {
            webFrameId = frameId;
            return;
        }
        [
            ...subscribers
        ].map((fn)=>fn({
                detail: {
                    type,
                    data
                }
            }));
    }
    if (IS_REACT_NATIVE_WEBVIEW && /(android)/i.test(navigator.userAgent)) {
        document.addEventListener(EVENT_TYPE, handleEvent);
    } else if (typeof window !== 'undefined' && 'addEventListener' in window) {
        window.addEventListener(EVENT_TYPE, handleEvent);
    }
    let onSend;
    const sendPromise = promisifySend(send, subscribe, instanceId, (method, props)=>{
        onSend?.(method, props);
    });
    async function supportsAsync(method) {
        if (IS_ANDROID_WEBVIEW || IS_IOS_WEBVIEW) {
            return supportsInner(method);
        }
        if (supportedHandlers) {
            return supportedHandlers.has(method);
        }
        try {
            const response = await sendPromise('SetSupportedHandlers');
            supportedHandlers = new Set(response.supportedHandlers);
        } catch (_error) {
            supportedHandlers = new Set([
                'VKWebAppInit'
            ]);
        }
        return supportedHandlers.has(method);
    }
    subscribe((event)=>{
        if (!event.detail) {
            return;
        }
        switch(event.detail.type){
            case 'SetSupportedHandlers':
                supportedHandlers = new Set(event.detail.data.supportedHandlers);
        }
    });
    return {
        send: sendPromise,
        sendPromise,
        subscribe,
        unsubscribe,
        supports,
        supportsAsync,
        isWebView,
        isIframe,
        isEmbedded,
        isStandalone,
        __setOnSend (fn) {
            onSend = fn;
        }
    };
}

window.vkBridge=createVKBridge("3.1.0");
})();
