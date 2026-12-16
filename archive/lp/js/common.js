
$(function(){
	var pl = (LP.isPCMode)?'PC':'SP';
	/* ===============lazyload================ */
	$(".lazyload").lazyload({
		threshold: 200,
    effect : "fadeIn",
		load:function(e){
			if($(this)[0].id=='js-movie'){
				var myPlayer = new YtEmbed2("player", $('#player').data('youtubeid'), '100%', '100%', (LP.isPCMode)?true:false, true, false);
			}
			if($(this)[0].id.indexOf('js-') != -1){
				trackEvent(LP.gaTitle,"("+pl+")lazyLoad", $(this)[0].id.replace('js-',''));
			}
		}
  });
	/* ===============Slider================ */
	var Slider = new SlickSlider('.item-wrap');
	window.addEventListener(Slider.Event.Swipe,function(data){/**/});
	window.addEventListener(Slider.Event.Click,function(data){
		var _str;
		if(data.detail.value.target.alt){_str = data.detail.value.target.alt;}
		else{_str = $(data.detail.value.target).parent()[0].href;}
		trackEvent(LP.gaTitle,"("+pl+")click","バナー("+ _str +")");
	});
	/* ===============passageBreakPoint================ */
	//windowサイズがbreakPointを追加した時発火
	window.addEventListener(LP.Event.passageBreakPoint,function(e){
		pl = (LP.isPCMode)?'PC':'SP';
	});
	/* ===============clickEvent================ */
	$('#hd .capcom a').on('click',function(){trackEvent(LP.gaTitle,"("+pl+")click","株式会社カプコン");});
	$('#hd .cog a').on('click',function(){trackEvent(LP.gaTitle,"("+pl+")click","カプコンオンラインゲームズ");});
	$('#mv .start a').on('click',function(){trackEvent(LP.gaTitle,"("+pl+")click","今すぐプレイ！基本無料(top)");});
	$('#mv .download a').on('click',function(){trackEvent(LP.gaTitle,"("+pl+")click","ゲームダウンロード");});
	$('#mv .members a').on('click',function(){trackEvent(LP.gaTitle,"("+pl+")click","公式メンバーサイトはこちら");});
	$('#job .regist a').on('click',function(){trackEvent(LP.gaTitle,"("+pl+")click","今すぐプレイ！基本無料(job)");});
	$('#ft .regist a').on('click',function(){trackEvent(LP.gaTitle,"("+pl+")click","今すぐプレイ！基本無料(footer)");});
	/* ===============scrollTOP================ */
	var scrollTopBtn = new ScrollTopBtn();

	var v = $('#bg-video').data('video');
	if(v){
		$('#bg-video').append('<div class="bg-video-inr"><div id="video-contents"></div></div>');
		var bgPlayer = new YtEmbed2("video-contents",v, '100%', '100%', true, true, false,1,0);
	}

});

/* ====================================================== */
/* SlickSlider */
/* ====================================================== */
var SlickSlider = (function(_name){
	"use strict";
	function SlickSlider(_name){
		this.name=_name;
		this.itemLength=$(this.name).find('.item').length;
		this.playerArr=[];
		this.filp;
		this.Event={Swipe:'swipe',Click:'linkClick',};
		this.init();
	}
	SlickSlider.prototype={
		init:function(){
			$(this.name + ' img').each(function(index,elm){
				var _str='';
				if(LP.UA.isLocal){_str='http://debug-members.dd-on.net/';}
				else if(LP.UA.isDebug){_str='http://debug-members.dd-on.net/';}
				else if(LP.UA.isStage){_str='http://stage-members.dd-on.net/';}
				if(_str){
					var _src = $(elm).attr('src');
					$(elm).attr('src',_src.replace('https://members.dd-on.jp/',_str));
					$(elm).parent()[0].href = $(elm).parent()[0].href.replace('https://members.dd-on.jp/',_str);
				}
			});
			$(this.name).slick({
				dots: true,
				speed: 300,
				autoplay: true,
				autoplaySpeed: 3000,
			});
			$(this.name).on('swipe', function(event, slick, direction){
				var event = new CustomEvent(this.Event.Swipe,{detail:{value:event}});
				window.dispatchEvent(event);
			}.bind(this));

			$(this.name+' .item a').on('click',function(e){
				var event = new CustomEvent(this.Event.Click,{detail:{value:e}});
				window.dispatchEvent(event);
			}.bind(this));
		},
	}
	return SlickSlider;
})();

/* ====================================================== */
/* ScroolTopBtn */
/* ====================================================== */
var ScrollTopBtn = (function(){
	"use strict";
	function ScrollTopBtn(){
		this.btn;
		this.init();
	}
	ScrollTopBtn.prototype = {
		init:function(){
			$('body').append('<div id="scrollTopBtn" class="off"><a href="#"></a></div>');
			this.btn = $('#scrollTopBtn');
			this.btn.on('click',function(){
				$('html, body').animate({scrollTop:0},'slow');
				return false;
			}.bind(this));
			$(window).on('scroll',function(e){
				var n = $(e.target).scrollTop();
				if(n > 150){
					this.btn.attr('class','on');
				}
				else {this.btn.attr('class','off');}
			}.bind(this));
		}
	}
	return ScrollTopBtn;
})();
