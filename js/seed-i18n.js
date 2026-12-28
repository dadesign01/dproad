/* =========================================================
   DPROAD — seed-i18n.js (초기 데이터의 일본어·영어 번역)
   seed.js 의 카테고리·제품·공지·연혁에 i18n: { ja: {...}, en: {...} } 를 붙입니다.
   - 비어 있는 항목은 한국어 내용이 대신 표시됩니다.
   - 이후 수정은 관리자 페이지(/admin)의 언어 탭에서 합니다.
   ========================================================= */
(function () {
  "use strict";

  var seed = window.DPROAD_SEED;

  var INTRO = {
    ja: "素材から完成品まで品質がつながる、\nDPROADはデジタルプリントの新しい基準をつくります。",
    en: "Consistent quality from material to finished product.\nDPROAD sets a new standard for digital printing."
  };

  var GUIDE_TITLE = { ja: "画像ファイルのサイズおよび製作時の注意事項", en: "Image File Size and Production Notes" };
  var GUIDES = {
    ja: [
      { title: "画像ファイルについて", items: [
        "AI、PSD、PDF、PNG、JPGファイルでお送りください。",
        "実際の製作サイズ基準で150dpi以上（推奨300dpi）で作成してください。",
        "製品の実寸に、四辺それぞれ20mmの余白を加えて作成してください。",
        "フォントは必ずアウトライン化してからお送りください。",
        "ファイル容量は100MB以下を推奨します。大容量ファイルはメールでお問い合わせください。"
      ] },
      { title: "製作時の注意事項", items: [
        "モニターと実際の印刷物の色は、生地の特性により異なる場合があります。",
        "裁断および縫製の工程で±1〜2cm程度の誤差が生じる場合があります。",
        "昇華転写方式のため、ポリエステル系の生地に最適化されています。",
        "デザイン確定後に製作を開始し、その後のデザイン変更は困難です。",
        "初回の洗濯は単独での手洗いを推奨し、高温乾燥は避けてください。"
      ] },
      { title: "交換・返品について", items: [
        "受注製作品のため、お客様のご都合による交換・返品はできません。",
        "製品の不良または誤配送の場合は、受け取り後7日以内にカスタマーセンターへご連絡ください。",
        "お客様からご提供いただいたデザインどおりに製作された場合は、交換・返品の対象外となります。"
      ] }
    ],
    en: [
      { title: "Image files", items: [
        "Please send AI, PSD, PDF, PNG or JPG files.",
        "Prepare artwork at 150dpi or higher (300dpi recommended) at actual production size.",
        "Add a 20mm margin on every side of the actual product size.",
        "Convert all fonts to outlines before sending.",
        "Files of 100MB or smaller are recommended. Please contact us by email about larger files."
      ] },
      { title: "Production notes", items: [
        "Colors may differ between your monitor and the printed item depending on the fabric.",
        "Cutting and sewing may cause a tolerance of about ±1–2cm.",
        "Our sublimation transfer process is optimized for polyester-based fabrics.",
        "Production begins once the design is confirmed. Changes after that point are difficult.",
        "We recommend hand washing separately the first time. Avoid high-heat drying."
      ] },
      { title: "Exchanges and returns", items: [
        "As items are made to order, we cannot accept exchanges or returns for a change of mind.",
        "For defective or incorrectly delivered items, contact customer service within 7 days of receipt.",
        "Items produced exactly as in the artwork you supplied are not eligible for exchange or return."
      ] }
    ]
  };

  var CATEGORY = {
    towel: ["タオル", "Towels"],
    fashion: ["ファッション", "Fashion"],
    lifestyle: ["ライフスタイル", "Lifestyle"],
    leisure: ["レジャー/トラベル", "Leisure/Travel"]
  };

  var PRODUCT = {
    "cooling-towel": ["クーリングタオル", "Cooling Towel"],
    "sports-towel": ["スポーツタオル", "Sports Towel"],
    "slogan-towel": ["両面スローガン", "Double-Sided Slogan Towel"],
    "uniform": ["ユニフォーム", "Uniform"],
    "sports-goods": ["スポーツ用品", "Sports Goods"],
    "mouse-pad": ["マウスパッド", "Mouse Pad"],
    "coaster": ["コースター", "Coaster"],
    "bath-mat": ["バスマット", "Bath Mat"],
    "blanket": ["ブランケット", "Blanket"],
    "picnic-mat": ["ピクニックマット", "Picnic Mat"]
  };

  var DETAIL_1 = { type: "image", src: "/assets/images/sub/cooling-detail-1.webp" };
  var DETAIL_2 = { type: "image", src: "/assets/images/sub/cooling-detail-2.webp" };
  var COOLING = {
    ja: {
      summary: "クーリングポリ生地 · デジタル昇華転写 · 受注製作品",
      description: "**クーリングポリ生地**\n表面はメッシュのような凹凸があり、風通しがよく肌に生地がまとわりつかないため、真夏や汗をたくさんかく時でもとても快適です。\n\n裏面はなめらかで柔らかく、肌触りに優れ、肌への刺激を最小限に抑えた生地です。\n\n冷たい水で濡らして着用すると、水分を素早く吸収して涼しい温度を保つため、運動や屋外イベントで便利にお使いいただけます。",
      specs: [
        { label: "生地", value: "クーリングポリ（ポリエステル100%）、表面メッシュ凹凸 / 裏面スムース" },
        { label: "サイズ", value: "30 × 100cm / 30 × 120cm（オーダーサイズ製作可能）" },
        { label: "重量", value: "約110g（30 × 100cm基準）" },
        { label: "印刷方式", value: "デジタル昇華転写 · 全面フルカラー印刷" },
        { label: "仕上げ", value: "四辺オーバーロック縫製" },
        { label: "最小注文数量", value: "100枚以上" },
        { label: "製作期間", value: "デザイン確定後 約10〜14日（営業日基準）" }
      ],
      detail_blocks: [DETAIL_1, { type: "text", text: "オーダーメイドデザイン\n機能性サマークーリングタオル" }, DETAIL_2]
    },
    en: {
      summary: "Cooling polyester · Digital sublimation transfer · Made to order",
      description: "**Cooling polyester fabric**\nThe mesh-like texture on the front lets air through and keeps the fabric from clinging to your skin, so it stays comfortable in midsummer heat or when you sweat a lot.\n\nThe back is smooth and soft, with an excellent feel and minimal skin irritation.\n\nSoak it in cold water before wearing. It absorbs moisture quickly and stays cool, making it ideal for sports and outdoor events.",
      specs: [
        { label: "Fabric", value: "Cooling polyester (100% polyester), mesh-textured front / smooth back" },
        { label: "Size", value: "30 × 100cm / 30 × 120cm (custom sizes available)" },
        { label: "Weight", value: "Approx. 110g (30 × 100cm)" },
        { label: "Printing", value: "Digital sublimation transfer · Full-surface, full-color print" },
        { label: "Finishing", value: "Overlock stitching on all sides" },
        { label: "Minimum order", value: "100 pieces" },
        { label: "Lead time", value: "Approx. 10–14 business days after design confirmation" }
      ],
      detail_blocks: [DETAIL_1, { type: "text", text: "Custom-made design\nFunctional summer cooling towel" }, DETAIL_2]
    }
  };

  // 시안의 예시 상세 내용 (seed.js · sample 과 짝)
  var SAMPLE = {
    ja: function (name) {
      return {
        summary: name + " · デジタル昇華転写 · 受注製作品",
        description: "**" + name + "** の詳細説明が入るエリアです。（例）\n\n製品の特長、生地、サイズ、活用例など、管理者ページで登録した詳細内容がここに表示されます。",
        specs: [
          { label: "生地", value: "製品により異なる（例）" },
          { label: "サイズ", value: "オーダーサイズ製作可能（例）" },
          { label: "重量", value: "製品により異なる（例）" }
        ].concat(clone(COOLING.ja.specs.slice(3)))
      };
    },
    en: function (name) {
      return {
        summary: name + " · Digital sublimation transfer · Made to order",
        description: "This is where the detailed description of **" + name + "** goes. (Sample)\n\nProduct features, fabric, sizes and usage examples registered on the admin page are shown here.",
        specs: [
          { label: "Fabric", value: "Varies by product (sample)" },
          { label: "Size", value: "Custom sizes available (sample)" },
          { label: "Weight", value: "Varies by product (sample)" }
        ].concat(clone(COOLING.en.specs.slice(3)))
      };
    }
  };

  var PREPARING = { ja: "詳細内容を準備中です。", en: "Details are coming soon." };
  var NOTICE = {
    "website-renewal": {
      ja: { title: "DPROADホームページリニューアルのお知らせ", body: "こんにちは、DPROADです。\nDPROAD公式ホームページが新しくリニューアルされました。\n\n今回のリニューアルでは、転写紙・インクの研究開発から出発したDPROADの技術力と、グッズの完成品までつながる製作力を、\nお客様により分かりやすく、便利にご覧いただけるよう構成しました。\n\n**主なリニューアル内容は次のとおりです。**\n· 製品ラインナップ : タオル、ファッション、ライフスタイル、レジャー/トラベルのカテゴリー別製品情報を提供\n· 転写紙のご紹介 : Hybrid、Sticky、Protection-paperの製品別の特長と規格をご案内\n· お問い合わせ・お見積り : お問い合わせ種別を選ぶだけで、簡単にお見積り依頼が可能\n· お知らせ : 海外展示会への出展など、DPROADの最新情報をご案内\n\nこれからも新しいホームページを通じて、より早く正確な情報をお届けしてまいります。\n今後ともよろしくお願いいたします。\n\n**公開日** : 2026年12月21日（月）\n**お問い合わせ :** +82-53-294-2775 / dproad@dproad.com" },
      en: { title: "DPROAD Website Renewal", body: "Hello, this is DPROAD.\nThe official DPROAD website has been renewed with a fresh new look.\n\nThis renewal makes it easier to explore DPROAD's technology, rooted in transfer paper and ink R&D,\nand our production capability, which extends all the way to finished goods.\n\n**What's new**\n· Products : product information by category, including towels, fashion, lifestyle and leisure/travel\n· About Transfer Paper : features and sizes of Hybrid, Sticky and Protection-paper\n· Inquiry & Quote : request a quote easily by choosing an inquiry type\n· Notice : DPROAD news, including international exhibitions\n\nWe will keep bringing you faster, more accurate information through our new website.\nThank you for your interest and support.\n\n**Launch date** : Monday, December 21, 2026\n**Contact :** +82-53-294-2775 / dproad@dproad.com" }
    },
    "texfuture-tokyo": {
      ja: { title: "TEXFUTURE TOKYO BY PERFORMANCE 出展のお知らせ", body: "こんにちは、DPROADです。\n2026年10月21日〜2026年10月22日に東京で開催されるTEXFUTURE TOKYO BY PERFORMANCEに出展します。" },
      en: { title: "DPROAD at TEXFUTURE TOKYO BY PERFORMANCE", body: "Hello, this is DPROAD.\nWe are taking part in TEXFUTURE TOKYO BY PERFORMANCE, held in Tokyo from October 21 to October 22, 2026." }
    },
    "print-quality-process": {
      ja: { title: "DPROAD 印刷品質管理プロセスのご案内", body: "こんにちは、DPROADです。\nDPROADは、お客様に一貫した品質と完成度の高い印刷物をお届けするため、印刷品質管理プロセスを運用しています。" },
      en: { title: "DPROAD Print Quality Control Process", body: "Hello, this is DPROAD.\nTo deliver prints of consistent quality and a high level of finish to our customers, DPROAD operates a print quality control process." }
    },
    "preview-in-daegu-2027": {
      ja: { title: "大邱国際繊維博覧会 PREVIEW IN DAEGU 2027 出展のお知らせ", body: PREPARING.ja },
      en: { title: "DPROAD at PREVIEW IN DAEGU 2027", body: PREPARING.en }
    },
    "quote-guide": {
      ja: { title: "DPROAD お見積りのご案内", body: PREPARING.ja },
      en: { title: "Requesting a Quote from DPROAD", body: PREPARING.en }
    },
    "about-dproad": {
      ja: { title: "ABOUT DPROAD", body: PREPARING.ja },
      en: { title: "ABOUT DPROAD", body: PREPARING.en }
    }
  };

  var HISTORY = {
    ja: {
      "2025": ["デジタルプリント用品（インク、転写紙、転写用生地など）を国内外へ多数供給・輸出", "デジタルプリント完成品のOEM製作", "日本（計20回以上）、香港、中国、ベトナム、オーストラリア、ロシアなど、多くの国の展示会に毎年出展"],
      "2020": ["国の支援事業（スマートファクトリー、輸出バウチャーなど）を実施"],
      "2019": ["国の支援事業（輸出バウチャーなど）を実施"],
      "2018": ["国の支援事業（輸出バウチャーなど）を実施"],
      "2017": ["技術革新型INNOBIZ中小企業認証", "工程改善技術開発事業"],
      "2015": ["原産地管理優秀企業に認定"],
      "2014": ["転写用生地、印刷物、転写紙などを日本、ヨーロッパ、東南アジアなどへ輸出", "特許（熱転写コーティング液組成物およびこれを用いた綿織物の昇華転写）", "輸出有望中小企業に指定", "ベンチャー企業認証", "ISO9001認証", "研究開発専任部署を設立", "東南アジア貿易使節団（ベトナム、シンガポール、インドネシア）"],
      "2013": ["特許登録（デジタルフォトプリンター用タオル織物の製造方法）", "株式会社DPROADを法人設立", "特許（高速乾燥昇華熱転写紙 10-1354838）"],
      "2012": ["商標登録（織物、タオルなど）"],
      "2011": ["DPROAD設立", "日本へプロモーション用品を輸出"]
    },
    en: {
      "2025": ["Supplying digital printing materials (ink, transfer paper, transfer fabrics, etc.) in Korea and abroad", "OEM production of digitally printed finished goods", "Annual exhibitions in Japan (over 20 times), Hong Kong, China, Vietnam, Australia, Russia and more"],
      "2020": ["Government support programs (smart factory, export voucher, etc.)"],
      "2019": ["Government support programs (export voucher, etc.)"],
      "2018": ["Government support programs (export voucher, etc.)"],
      "2017": ["INNOBIZ-certified SME for technology innovation", "Process improvement technology development project"],
      "2015": ["Recognized for excellence in origin management"],
      "2014": ["Exports of transfer fabrics, prints and transfer paper to Japan, Europe and Southeast Asia", "Patent (heat-transfer coating composition and sublimation transfer on cotton using it)", "Designated a Promising Export SME", "Certified Venture Company", "ISO 9001 certified", "Dedicated R&D department founded", "Southeast Asia trade mission (Vietnam, Singapore, Indonesia)"],
      "2013": ["Patent registered (method of manufacturing towel fabric for digital photo printers)", "DPROAD Co., Ltd. incorporated", "Patent (fast-drying sublimation heat-transfer paper, 10-1354838)"],
      "2012": ["Trademark registered (textiles, towels, etc.)"],
      "2011": ["DPROAD founded", "Promotional goods exported to Japan"]
    }
  };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  // 새 제품을 등록할 때 채워지는 언어별 유의 사항 기본값
  seed.guidesI18n = { ja: { guide_title: GUIDE_TITLE.ja, guides: GUIDES.ja }, en: { guide_title: GUIDE_TITLE.en, guides: GUIDES.en } };

  seed.categories.forEach(function (c) {
    var t = CATEGORY[c.key];
    c.i18n = { ja: { name: t[0], intro: INTRO.ja }, en: { name: t[1], intro: INTRO.en } };
  });
  seed.types.forEach(function (t) { t.i18n = { ja: { name: PRODUCT[t.key][0] }, en: { name: PRODUCT[t.key][1] } }; });
  seed.products.forEach(function (p) {
    if (!p.sampleNo && !PRODUCT[p.id]) return;      // 번역이 없는 제품은 한국어로 표시
    p.i18n = {};
    ["ja", "en"].forEach(function (lang, i) {
      var name = p.sampleNo ? PRODUCT[p.type][i] + " " + p.sampleNo + ["（例）", " (Sample)"][i] : PRODUCT[p.id][i];
      p.i18n[lang] = Object.assign({ name: name, summary: "", description: "", specs: [], detail_blocks: [] },
        clone(seed.guidesI18n[lang]), p.id === "cooling-towel" ? clone(COOLING[lang]) : SAMPLE[lang](name));
    });
  });
  seed.notices.forEach(function (n) {
    var t = NOTICE[n.id];
    n.i18n = { ja: Object.assign({ label: "お知らせ" }, t.ja), en: Object.assign({ label: "Notice" }, t.en) };
  });
  seed.history.forEach(function (h) {
    h.i18n = { ja: { items: HISTORY.ja[h.year] }, en: { items: HISTORY.en[h.year] } };
  });
})();
