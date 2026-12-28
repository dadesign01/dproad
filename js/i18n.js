/* =========================================================
   DPROAD — i18n.js (화면에서 자동으로 만들어지는 문구의 언어별 문안)
   - 언어는 <html lang="ko | ja | en"> 값으로 정해집니다.
   - 페이지에 고정된 문구는 각 HTML(jp/*.html, en/*.html)에서,
     제품·공지 내용은 관리자 페이지(/admin)의 언어 탭에서 수정합니다.
   ========================================================= */
(function () {
  "use strict";

  var TEXT = {
    ko: {
      base: "", home: "/",
      all: "전체 제품", allIntro: "소재부터 완제품까지 품질이 이어질 수 있는,\n디피로드는 디지털 프린팅의 새로운 기준을 만듭니다.", noImage: "이미지 영역",
      lineup: "제품 라인업", notice: "공지사항", goLineup: "제품 라인업 보기", list: "목록", inquire: "문의하기", info: "안내",
      noCategory: "찾으시는 카테고리가 없습니다.", noProducts: "등록된 제품이 없습니다.", noProduct: "찾으시는 제품이 없습니다.",
      noNotices: "등록된 공지가 없습니다.", noNotice: "찾으시는 공지가 없습니다.",
      loadError: "내용을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.",
      detailImage: "상세 이미지", showImage: "{n}번째 이미지 보기", prevImage: "이전 이미지", nextImage: "다음 이미지",
      selectType: "문의 유형을 선택해주세요", noFile: "선택된 파일 없음", sending: "보내는 중...",
      fileSize: "첨부파일은 50MB 이하만 가능합니다. 큰 파일은 메일로 보내주세요.",
      fileType: "첨부할 수 없는 파일 형식입니다. (ai, psd, pdf, png, jpg, webp, eps, tif, zip)",
      errType: "문의 유형을 선택해주세요.", errProduct: "희망 제작 제품을 입력해주세요.", errName: "성함을 입력해주세요.",
      errPhone: "연락처를 숫자로 입력해주세요.", errEmail: "이메일 주소를 확인해주세요.", errQuantity: "제작수량을 입력해주세요.",
      errMessage: "문의하실 내용을 입력해주세요.", errAgree: "개인정보 수집 및 이용에 동의해주세요.",
      notReady: "온라인 접수 준비 중입니다. 053-294-2775 또는 dproad@dproad.com 으로 문의해주세요.",
      tooMany: "짧은 시간에 여러 번 접수되었습니다. 잠시 후 다시 시도해주세요.",
      sendError: "문의를 보내지 못했습니다. 잠시 후 다시 시도해주세요."
    },
    ja: {
      base: "/jp", home: "/jp.php",
      all: "全製品", allIntro: "素材から完成品まで品質がつながる、\nDPROADはデジタルプリントの新しい基準をつくります。", noImage: "画像エリア",
      lineup: "製品ラインナップ", notice: "お知らせ", goLineup: "製品ラインナップを見る", list: "一覧", inquire: "お問い合わせ", info: "ご案内",
      noCategory: "お探しのカテゴリーが見つかりません。", noProducts: "登録された製品がありません。", noProduct: "お探しの製品が見つかりません。",
      noNotices: "お知らせはありません。", noNotice: "お探しのお知らせが見つかりません。",
      loadError: "内容を読み込めませんでした。しばらくしてからもう一度お試しください。",
      detailImage: "詳細画像", showImage: "{n}番目の画像を見る", prevImage: "前の画像", nextImage: "次の画像",
      selectType: "お問い合わせ種別を選択してください", noFile: "ファイルが選択されていません", sending: "送信中...",
      fileSize: "添付ファイルは50MB以下でお願いします。大きいファイルはメールでお送りください。",
      fileType: "添付できないファイル形式です。(ai, psd, pdf, png, jpg, webp, eps, tif, zip)",
      errType: "お問い合わせ種別を選択してください。", errProduct: "製作をご希望の製品をご入力ください。", errName: "お名前をご入力ください。",
      errPhone: "電話番号を数字でご入力ください。", errEmail: "メールアドレスをご確認ください。", errQuantity: "製作数量をご入力ください。",
      errMessage: "お問い合わせ内容をご入力ください。", errAgree: "個人情報の収集および利用に同意してください。",
      notReady: "オンライン受付は準備中です。+82-53-294-2775 または dproad@dproad.com までお問い合わせください。",
      tooMany: "短時間に複数回送信されました。しばらくしてからもう一度お試しください。",
      sendError: "送信できませんでした。しばらくしてからもう一度お試しください。"
    },
    en: {
      base: "/en", home: "/en",
      all: "All Products", allIntro: "Consistent quality from material to finished product.\nDPROAD sets a new standard for digital printing.", noImage: "Image area",
      lineup: "Products", notice: "Notice", goLineup: "View products", list: "List", inquire: "Contact Us", info: "Information",
      noCategory: "We couldn't find that category.", noProducts: "No products yet.", noProduct: "We couldn't find that product.",
      noNotices: "No notices yet.", noNotice: "We couldn't find that notice.",
      loadError: "This content couldn't be loaded. Please try again shortly.",
      detailImage: "detail image", showImage: "View image {n}", prevImage: "Previous image", nextImage: "Next image",
      selectType: "Select an inquiry type", noFile: "No file selected", sending: "Sending...",
      fileSize: "Attachments must be 50MB or smaller. Please email larger files.",
      fileType: "This file type isn't supported. (ai, psd, pdf, png, jpg, webp, eps, tif, zip)",
      errType: "Select an inquiry type.", errProduct: "Enter the product you would like to make.", errName: "Enter your name.",
      errPhone: "Enter your phone number using digits.", errEmail: "Check your email address.", errQuantity: "Enter the quantity.",
      errMessage: "Enter your message.", errAgree: "Please agree to the collection and use of your personal information.",
      notReady: "Online inquiries are not available yet. Please contact us at +82-53-294-2775 or dproad@dproad.com.",
      tooMany: "Too many inquiries in a short time. Please try again shortly.",
      sendError: "Your inquiry couldn't be sent. Please try again shortly."
    }
  };

  var lang = TEXT[document.documentElement.lang] ? document.documentElement.lang : "ko";
  window.DPROAD_I18N = { lang: lang, text: TEXT[lang] };
})();
