/* =========================================================
   DPROAD — seed.js (초기 데이터)
   - 로컬 미리보기의 첫 데이터이자, Supabase 연결 후
     관리자 페이지의 "초기 데이터 등록" 버튼으로 DB에 넣는 원본입니다.
   - 이후 수정은 이 파일이 아니라 관리자 페이지(/admin)에서 합니다.
   ========================================================= */
(function () {
  "use strict";

  var IMG = "/assets/images/";
  var INTRO = "소재부터 완제품까지 품질이 이어질 수 있는,\n디피로드는 디지털 프린팅의 새로운 기준을 만듭니다.";

  // 제품 상세 하단 "이미지 파일 크기 및 제작 유의 사항 안내" 기본값
  var GUIDES = [
    { title: "이미지 파일 안내", items: [
      "AI, PSD, PDF, PNG, JPG 파일로 보내주세요.",
      "실제 제작 사이즈 기준 150dpi 이상(권장 300dpi)으로 작업해주세요.",
      "제품 실제 크기에 사방 여백 20mm를 더해 작업해주세요.",
      "폰트는 반드시 윤곽선(아웃라인) 처리 후 전달해주세요.",
      "파일 용량은 100MB 이하를 권장하며, 대용량 파일은 메일로 문의해주세요."
    ] },
    { title: "제작 유의 사항", items: [
      "모니터와 실제 인쇄물의 색상은 원단 특성에 따라 차이가 있을 수 있습니다.",
      "재단 및 봉제 과정에서 ±1~2cm 내외의 오차가 발생할 수 있습니다.",
      "승화 전사 방식으로 폴리에스터 계열 원단에 최적화되어 있습니다.",
      "시안 확정 후 제작이 시작되며, 이후에는 디자인 수정이 어렵습니다.",
      "첫 세탁은 단독 손세탁을 권장하며, 고온 건조는 피해주세요."
    ] },
    { title: "교환 및 반품 안내", items: [
      "주문 제작 상품 특성상 단순 변심에 의한 교환 및 반품이 불가합니다.",
      "제품 불량 또는 오배송의 경우, 수령 후 7일 이내 고객센터로 접수해주세요.",
      "고객님이 전달한 시안과 동일하게 제작된 경우 교환 및 반품 대상에서 제외됩니다."
    ] }
  ];

  function product(id, category, name, images, sort, extra) {
    var base = {
      id: id, category: category, name: name, summary: "", description: "",
      images: images, specs: [], detail_blocks: [],
      guide_title: "이미지 파일 크기 및 제작 유의 사항 안내",
      guides: JSON.parse(JSON.stringify(GUIDES)),
      sort: sort, published: true
    };
    Object.keys(extra || {}).forEach(function (k) { base[k] = extra[k]; });
    return base;
  }
  function cover(src) { return { src: IMG + src, fit: "cover", bg: "" }; }

  // 시안의 예시 상세페이지 내용 — 관리자 페이지에서 실제 내용으로 바꿔주세요.
  function sample(name) {
    return {
      summary: name + " · 디지털 승화 전사 · 주문 제작 상품",
      description: "**" + name + "** 상세 설명이 들어갈 영역입니다. (예시)\n\n제품 특징, 원단, 사이즈, 활용 예시 등 관리자 페이지에서 등록한 상세 내용이 이곳에 노출됩니다.",
      specs: [
        { label: "원단", value: "제품별 상이 (예시)" },
        { label: "규격", value: "맞춤 사이즈 제작 가능 (예시)" },
        { label: "중량", value: "제품별 상이 (예시)" },
        { label: "인쇄 방식", value: "디지털 승화 전사 · 전면 풀컬러 인쇄" },
        { label: "마감", value: "사방 오버록 봉제" },
        { label: "최소 주문 수량", value: "100장 이상" },
        { label: "제작 기간", value: "시안 확정 후 약 10~14일 (영업일 기준)" }
      ],
      detail_blocks: [{ type: "image", src: "" }, { type: "image", src: "" }, { type: "image", src: "" }]   // 이미지 등록 전 빈 자리
    };
  }
  function history(year, items) { return { id: "history-" + year, year: year, items: items, published: true }; }

  window.DPROAD_SEED = {
    guides: GUIDES,

    categories: [
      { key: "towel", name: "타올", intro: INTRO, sort: 1 },
      { key: "fashion", name: "패션", intro: INTRO, sort: 2 },
      { key: "lifestyle", name: "라이프스타일", intro: INTRO, sort: 3 },
      { key: "leisure", name: "여가/트래블", intro: INTRO, sort: 4 }
    ],

    // 제품 종류 = 메뉴의 서브메뉴. 누르면 이 종류(type)에 속한 제품이 썸네일로 나열됩니다. (/products?type=sports-towel)
    types: [
      { key: "cooling-towel", category: "towel", name: "쿨링 타올" },
      { key: "sports-towel", category: "towel", name: "스포츠 타올" },
      { key: "slogan-towel", category: "towel", name: "양면 슬로건" },
      { key: "uniform", category: "fashion", name: "유니폼" },
      { key: "sports-goods", category: "fashion", name: "스포츠 용품" },
      { key: "mouse-pad", category: "lifestyle", name: "마우스패드" },
      { key: "coaster", category: "lifestyle", name: "코스터" },
      { key: "bath-mat", category: "lifestyle", name: "발매트" },
      { key: "blanket", category: "leisure", name: "담요" },
      { key: "picnic-mat", category: "leisure", name: "피크닉매트" }
    ],

    // 제품. 같은 종류를 추가하려면 extra 에 type 을 적습니다. 예) product("sports-towel-a", "towel", "제품명", [cover("사진.webp")], 2, { type: "sports-towel" })
    // type 이 없으면 id 와 같은 종류의 대표 제품입니다.
    products: [
      product("cooling-towel", "towel", "쿨링 타올", [
        { src: IMG + "sub/cooling-towel-1.webp", fit: "contain", bg: "#f8f6d3" },
        cover("sub/cooling-towel-2.webp"),
        cover("sub/cooling-towel-3.webp")
      ], 1, {
        summary: "쿨링 폴리 원단 · 디지털 승화 전사 · 주문 제작 상품",
        description: "**쿨링 폴리 원단**\n앞면은 매쉬같은 요철이 있어 바람이 잘 통하고 피부에 원단이 달라붙지 않아 한여름이나 땀을 많이 흘릴 때 매우 쾌적합니다.\n\n뒷면은 매끄럽고 부드러운 느낌으로 촉감이 매우 훌륭하고 피부자극이 최소화된 원단입니다.\n\n차가운 물을 적시어 착용하시면 수분을 빠르게 흡수하고 시원한 온도를 유지하여 운동이나 야외 행사시에 유용하게 활용하실 수 있습니다.",
        specs: [
          { label: "원단", value: "쿨링 폴리 (폴리에스터 100%), 앞면 매쉬 요철 / 뒷면 스무스" },
          { label: "규격", value: "30 × 100cm / 30 × 120cm (맞춤 사이즈 제작 가능)" },
          { label: "중량", value: "약 110g (30 × 100cm 기준)" },
          { label: "인쇄 방식", value: "디지털 승화 전사 · 전면 풀컬러 인쇄" },
          { label: "마감", value: "사방 오버록 봉제" },
          { label: "최소 주문 수량", value: "100장 이상" },
          { label: "제작 기간", value: "시안 확정 후 약 10~14일 (영업일 기준)" }
        ],
        detail_blocks: [
          { type: "image", src: IMG + "sub/cooling-detail-1.webp" },
          { type: "text", text: "주문 제작 디자인\n기능성 여름 쿨링타올" },
          { type: "image", src: IMG + "sub/cooling-detail-2.webp" }
        ]
      }),
      product("sports-towel", "towel", "스포츠 타올", [], 2, sample("스포츠 타올")),
      product("slogan-towel", "towel", "양면 슬로건", [cover("sub/slogan-towel.webp")], 3, sample("양면 슬로건")),
      product("uniform", "fashion", "유니폼", [{ src: IMG + "core-oem.webp", fit: "contain", bg: "#003692" }], 1, sample("유니폼")),
      product("sports-goods", "fashion", "스포츠 용품", [], 2, sample("스포츠 용품")),
      product("mouse-pad", "lifestyle", "마우스패드", [{ src: IMG + "core-solutions.webp", fit: "contain", bg: "#ffafe7" }], 1, sample("마우스패드")),
      product("coaster", "lifestyle", "코스터", [cover("product-tea-coaster.webp")], 2, sample("코스터")),
      product("bath-mat", "lifestyle", "발매트", [cover("product-bath-mat-rug.webp")], 3, sample("발매트")),
      product("blanket", "leisure", "담요", [cover("product-blanket.webp")], 1, sample("담요")),
      product("picnic-mat", "leisure", "피크닉매트", [cover("product-folding-mat.webp")], 2, sample("피크닉매트"))
    ],

    // 본문의 **굵게** 표시는 관리자 페이지에서도 똑같이 쓸 수 있습니다.
    notices: [
      { id: "website-renewal", label: "공지", title: "디피로드 홈페이지 리뉴얼 안내", posted_on: "2026-12-21", sort: 1, published: true,
        body: "안녕하세요. 디피로드(DPROAD)입니다.\n디피로드 공식 홈페이지가 새로운 모습으로 리뉴얼되었습니다.\n\n이번 리뉴얼은 전사지·잉크 연구개발에서 출발한 디피로드의 기술력과, 굿즈 완제품까지 이어지는 제작 역량을\n고객 여러분께서 보다 쉽고 편리하게 확인하실 수 있도록 구성하였습니다.\n\n**주요 개편 내용은 다음과 같습니다.**\n· 제품 라인업 : 타올, 패션, 라이프스타일, 여가/트래블 카테고리별 제품 정보 제공\n· 전사지 소개 : Hybrid, Sticky, Protection-paper 제품별 특징 및 규격 안내\n· 견적 및 문의 : 문의 유형 선택 후 간편하게 견적 요청 가능\n· 공지사항 : 해외 전시회 참가 등 디피로드의 주요 소식 안내\n\n앞으로도 새로운 홈페이지를 통해 더 빠르고 정확한 정보를 전해드리겠습니다.\n많은 관심과 이용 부탁드립니다.\n\n**오픈일** : 2026년 12월 21일(월)\n**문의 :** 053-294-2775 / dproad@dproad.com" },
      { id: "texfuture-tokyo", label: "공지", title: "TEXFUTURE TOKYO BY PERFORMANCE 참가", posted_on: "2026-10-01", sort: 2, published: true,
        body: "안녕하세요. 디피로드(DPROAD)입니다.\n도쿄에서 2026년 10월 21일 ~ 2026년 10월 22일까지 진행되는 TEXFUTURE TOKYO BY PERFORMANCE에 참가합니다." },
      { id: "print-quality-process", label: "공지", title: "디피로드 인쇄 품질 관리 프로세스", posted_on: "2026-09-15", sort: 3, published: true,
        body: "안녕하세요. 디피로드(DPROAD)입니다.\n디피로드는 고객에게 일관된 품질과 높은 완성도의 인쇄물을 제공하기 위해 인쇄 품질 관리 프로세스를 운영하고 있습니다." },
      { id: "preview-in-daegu-2027", label: "공지", title: "대구 국제섬유박람회 프리뷰 인 대구 2027 참가", posted_on: null, sort: 4, published: true,
        body: "상세 내용을 준비하고 있습니다." },
      { id: "quote-guide", label: "공지", title: "디피로드 견적 문의", posted_on: null, sort: 5, published: true,
        body: "상세 내용을 준비하고 있습니다." },
      { id: "about-dproad", label: "공지", title: "ABOUT DPROAD", posted_on: null, sort: 6, published: true,
        body: "상세 내용을 준비하고 있습니다." }
    ],

    // 기업 소개 페이지의 BRAND HISTORY
    history: [
      history(2025, ["디지털프린팅 용품(잉크, 전사지, 전사용 원단 등) 국내/국외 다수 수출 중", "디지털프린팅 완제품 OEM 제작중", "일본(총 20회 이상), 홍콩, 중국, 베트남, 호주, 러시아 등 다수 국가 전시회 매년 출전"]),
      history(2020, ["국가 지원 사업(스마트 팩토리, 수출 바우처 등) 진행"]),
      history(2019, ["국가 지원 사업(수출 바우처 등) 진행"]),
      history(2018, ["국가 지원 사업(수출 바우처 등) 진행"]),
      history(2017, ["기술혁신형 이노비즈 중소기업 인증", "공정개선 기술개발사업"]),
      history(2015, ["원산지관리 우수기업 인정"]),
      history(2014, ["전사용 원단, 인쇄물, 전사지 등 - 일본, 유럽, 동남아 등 수출", "특허(열전사 코팅액 조성물 및 이를 이용한 면직물 승화전사)", "수출유망중소기업 지정", "벤처기업 인증", "ISO9001 인증", "연구개발 전담부서 설립", "동남아 무역사절단 (베트남, 싱가포르, 인도네시아)"]),
      history(2013, ["특허등록(디지털 포토 프린터용 타올 직물의 제조방법)", "주식회사 디피로드 법인 설립", "특허(고속건조 승화 열전사지 10-1354838)"]),
      history(2012, ["상표등록(직물, 수건 등)"]),
      history(2011, ["디피로드 설립", "일본 프로모션용품 수출"])
    ]
  };

  // 썸네일 목록 확인용 예시 제품: 종류마다 SAMPLE_COUNT 개가 되도록 채움 (실제 제품을 등록하면 0 으로 바꿔주세요)
  var SAMPLE_COUNT = 6;
  var seed = window.DPROAD_SEED;
  seed.products.forEach(function (p) { p.type = p.type || p.id; });
  seed.types.forEach(function (t) {
    var count = seed.products.filter(function (p) { return p.type === t.key; }).length;
    for (var i = count + 1; i <= SAMPLE_COUNT; i += 1) {
      var name = t.name + " " + i + " (예시)";
      seed.products.push(product(t.key + "-sample-" + i, t.category, name, [], 100 + i, Object.assign(sample(name), { type: t.key, sampleNo: i })));
    }
  });
})();
