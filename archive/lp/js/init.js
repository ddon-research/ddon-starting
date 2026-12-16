/* JavaScript Document js/init.js */
(function(global){
	"use strict";
	var fnLP = function(){};
	fnLP.prototype = LP.prototype;
  global.LP = new fnLP();
	function LP(){};
	/* ====================================================== */
	/* private properties */
	/* ====================================================== */
	var lpNameList   = ['season3_0'];
	var host         = location.host,
		href           = location.href,
		isLocal        = (host == ''),
		isDebug        = ((host.indexOf('debug-') != -1) ? 1 : 0),
		isStage        = ((host.indexOf('stage-') != -1) ? 1 : 0),
		ua             = navigator.userAgent,
		isIE7          = (ua.toUpperCase().indexOf('MSIE 7.') != -1) ? 1 : 0,
		isIE8          = (ua.toUpperCase().indexOf('MSIE 8.') != -1) ? 1 : 0,
		isiOS          = (ua.indexOf('iPhone') != -1|| ua.indexOf('iPad') != -1 || ua.indexOf('iPod')  != -1) ? 1 : 0,
		isDroid        = (ua.indexOf('Android') > 0),
		isLAUNCHER     = ((ua.indexOf('LAUNCHER') != -1) ? 1 : 0),
		isINGAME       = ((ua.indexOf('GAME') != -1) ? 1 : 0),
		isPS4Launcher  = ((ua.indexOf('LAUNCHER-PS4') != -1) ? 1 : 0),
		isPS3Launcher  = ((ua.indexOf('LAUNCHER-PS3') != -1) ? 1 : 0),
		isWinLauncher  = ((ua.indexOf('LAUNCHER-WIN') != -1) ? 1 : 0),
		isPS4Game      = ((ua.indexOf('GAME-PS4') != -1) ? 1 : 0),
		isPS3Game      = ((ua.indexOf('GAME-PS3') != -1) ? 1 : 0),
		isWinGame      = ((ua.indexOf('GAME-WIN') != -1) ? 1 : 0),
		isPS4NF        = (isPS4Launcher || isPS4Game),
		isPS3NF        = (isPS3Launcher || isPS3Game),
		isWinNF        = (isWinLauncher || isWinGame),
		isInGame       = (isPS4Game || isPS3Game || isWinGame),
		isLauncher     = (isPS4Launcher || isPS3Launcher || isWinLauncher),
		isHD           = ((ua.indexOf('HD') != -1) ? 1 : 0),
		isSD           = ((ua.indexOf('SD') != -1) ? 1 : 0),
		/* consele full browser */
		isPS3Browser   = (ua.toUpperCase().indexOf('PLAYSTATION 3') != -1) ? 1 : 0,
		isPS4Browser   = (ua.toUpperCase().indexOf('PLAYSTATION 4') != -1) ? 1 : 0,
		isPSVBrowser   = (ua.toUpperCase().indexOf('PLAYSTATION VITA') != -1) ? 1 : 0,
		isSP           = (isiOS || isDroid),
		isNF           = (isLAUNCHER || isINGAME),
		isPC           = (!isSP || !isNF),
		/* RETRO Browser */
		isRetroBrowser = (isIE7 || isIE8 || isPS3Browser || isPSVBrowser);
	var gaTitle = 'Landing-page';
	/* ====================================================== */
	/* private methods */
	/* ====================================================== */
	function init(){
		var _q = getUrlVars(),_name;
		if(_q['lp']){
			for(var i = 0; i < lpNameList.length; i++){
				if(lpNameList[i]==_q['lp']){
					_name=_q['lp'];
					setCookie('ddonLP',_name);
					break;
				}
			}
			if(!_name){_name = 'defult';}
		}else{
			if(getCookie('ddonLP')){_name = getCookie('ddonLP');}
			else{_name = 'defult';}
		}
		document.write('<link rel="stylesheet" href="lp/css/lp.'+ _name +'.css"/>');

		if(_name!='defult'){global.LP.gaTitle += '('+ _name +')'}
		/* * agentFilter */
		var _cssTxt = '';
		if(isNF){_cssTxt += '.consoleHide{display:none;}.pcOnly{display:none;}';}
		else{_cssTxt += '.console-ingameOnly{display:none;}.pcHide{display:none;}.consoleOnly{display:none;}';}
		if(isInGame){_cssTxt += '.ingameHide{display:none;}';}
		else{_cssTxt += '.ingameOnly{display:none;}';}
		if(isLauncher){_cssTxt += '.launcherHide{display:none;}';}
		else{_cssTxt += '.consoleOnly{display:none;}.launcherOnly{display:none;}';}
		if(isPS4NF){_cssTxt += '.nfPs4Hide{display:none;}.nfPs3Only{display:none;}.nfWinOnly{display:none;}';}
		else if(isPS3NF){_cssTxt += '.nfPs3Hide{display:none;}.nfPs4Only{display:none;}.nfWinOnly{display:none;}';}
		else if(isWinNF){_cssTxt += '.nfWinHide{display:none;}.nfPs4Only{display:none;}.nfPs3Only{display:none;}';}
		if (isPS3Browser) {_cssTxt += '.playstation3Hide{display:none;}';}
		else{_cssTxt += '.playstation3Only{display:none;}';}
		if(isPS4Browser){_cssTxt += '.playstation4Hide{display:none;}';}
		else{_cssTxt += '.playstation4Only{display:none;}';}
		if (isPSVBrowser) {_cssTxt += '.playstationVitaHide{display:none;}';}
		else{_cssTxt += '.playstationVitaOnly{display:none;}';}
		if (isSP){_cssTxt += '.spHide{display:none;}';}
		else{_cssTxt += '.spOnly{display:none;}';}
		if(isiOS){_cssTxt += '.iosHide{display:none;}';}
		else{_cssTxt += '.iosOnly{display:none;}';}
		if (isDroid) {_cssTxt += '.droidHide{display:none;}';}
		else{_cssTxt += '.droidOnly{display:none;}';}
		document.write('<style type="text/css">' + _cssTxt + '</style>');
		var d = new DDON();
	}
	/* ====================================================== */
	/* public members */
	/* ====================================================== */
	global.LP.gaTitle = gaTitle;
	global.LP.UA = {
		isPC:isPC,
		isSP:isSP,
		isNF:isNF,
		isLocal:isLocal,
		isDebug:isDebug,
		isStage:isStage
	}
	global.LP.Event = {
		passageBreakPoint : 'passageBreakPoint',
	};
	global.LP.isPCMode;
	/* ====================================================== */
	/* public methods */
	/* ====================================================== */
	/**
	 * getCookie()
	 */
	function getCookie(name) {
		if(!name || !document.cookie) return;
		var cookies = document.cookie.split("; ");
		for(var i=0; i<cookies.length; i++) {
			var str=cookies[i].split("=");
			if (str[0]!=name){continue};
			return unescape(str[1]);
		}
		return;
	}
	/**
	 * setCookie()
	 */
	function setCookie(name, value, domain, path, expires, secure) {
		if(!name) return;
		var str = name + "=" + escape(value);
		if(domain){
			if(domain == 1){domain = location.hostname.replace(/^[^\.]*/, "");}
		}
		str += "; path=/";
		if(expires){
			var nowtime = new Date().getTime();
			expires = new Date(nowtime + (60 * 1000 * 60 * expires));
			expires = expires.toGMTString();
			str += ";expires=" + expires;
		}
		if(secure && location.protocol == "https:"){str += "; secure";}
		document.cookie = str;
	}
	/**
	 * getUrlVars()
	 * URL解析して、クエリ文字列を返す
	 */
	function getUrlVars(){
	  var vars = [], max = 0, hash = "", array = "";
	  var url = window.location.search;
	  hash  = url.slice(1).split('&');
	  max = hash.length;
	  for(var i=0; i<max; i++) {
	    array = hash[i].split('=');
	    vars.push(array[0]);
	    vars[array[0]] = array[1];
	  }
	  return vars;
	}
	/**
	 * getUrlVars()
	 * イベント登録
	 */
	function addEvt(trg,lis,func){
		try{trg.addEventListener(lis,func,false);}
		catch(e){trg.attachEvent('on'+lis,func);}
	}

	var DDON = (function(){
		function DDON(){
			this.isPcMode = ($(window).width() > 740);
			global.LP.isPCMode = this.isPcMode;
			this.init();
		}
		DDON.prototype = {
			init:function(){
				addEvt(window,'resize',this.onWindowResize.bind(this));
			},
			onWindowResize: function(){
				var _isPcMode = ($(window).width() > 740);
				if (this.isPcMode !== _isPcMode) {
					this.isPcMode = _isPcMode;
					global.LP.isPCMode = this.isPcMode;
					var event = new CustomEvent(global.LP.Event.passageBreakPoint,{
						detail : {value:this.isPcMode}
					});
					window.dispatchEvent(event);
				}
			},
		}
		return DDON;
	})();

	/* ==============*/
	init();
	/* ============= */
}(this));

/*  trace */
function trace(o){try{console.dir(o);}catch(e){console.log(o);}}

/*
* CustomEvent
* https://developer.mozilla.org/ja/docs/Web/API/CustomEvent/CustomEvent
**/
(function () {
	if(typeof window.CustomEvent === "function"){return false};
	function CustomEvent (event,params){
		params = params || { bubbles: false, cancelable: false, detail: undefined };
		var evt = document.createEvent( 'CustomEvent' );
		evt.initCustomEvent( event, params.bubbles, params.cancelable, params.detail );
		return evt;
	}
	CustomEvent.prototype = window.Event.prototype;
	window.CustomEvent = CustomEvent;
})();
