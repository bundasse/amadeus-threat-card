import {
  buildColumns,
  getCardTypeConfig,
  normalizeSignedStat,
  sanitizeValue,
} from "@/constants/cardTypes";

/**
 * 엑셀(xlsx) 샘플 양식 / 가져오기 유틸
 *
 * - 샘플 파일은 "데이터 시트" + "작성 안내 시트" 2장으로 만든다
 *   (가져오기는 항상 첫 번째 시트만 읽는다)
 * - 헤더는 그리드에 보이는 "컬럼명"을 그대로 사용하므로 사용자가 헷갈리지 않는다
 * - xlsx 라이브러리(약 800KB)는 필요할 때만 동적 import 해서 초기 번들을 가볍게 유지한다
 */

const SAMPLE_ROWS = {
  threat: [
    {
      name: "그림자 습격자",
      tags: "인간, 악의",
      level: "3",
      tAttr: "공격",
      tDice: "기술",
      tDamage: "1d6",
      attack: "+2",
      guard: "+1",
      hp: "4",
      desc: "어둠 속에서 모습을 드러내 기습한다.",
      effect: "피해를 입으면 즉시 1칸 이동한다.",
    },
    {
      name: "불타는 신전의 수호자",
      tags: "기계, 화염",
      level: "5",
      tAttr: "술식",
      tDice: "영력",
      tDamage: "2d6",
      attack: "+3",
      guard: "+2",
      hp: "8",
      desc: "신전을 지키기 위해 만들어진 석상.",
      effect: "자신의 차례에 주변 1칸에 화염 피해 1점을 준다.",
    },
  ],
  monster: [
    {
      name: "검은 고래",
      tags: "고래, 심연",
      level: "5",
      mAttr: "적",
      attack: "+3",
      guard: "+2",
      hp: "10",
      desc: "거대한 몸집으로 바다를 가른다.",
      effect: "생명력이 절반 이하가 되면 공격치가 +2 증가한다.",
    },
    {
      name: "푸른 숲의 여왕",
      tags: "요정, 숲",
      level: "4",
      mAttr: "녹",
      attack: "+2",
      guard: "+4",
      hp: "12",
      desc: "숲의 의지를 대변하는 여왕.",
      effect: "자신의 차례마다 아군 1명의 생명력을 1 회복한다.",
    },
  ],
};

// 컬럼별 작성 안내 (샘플 파일의 "작성 안내" 시트에 사용)
const COLUMN_GUIDES = {
  name: { desc: "카드 상단에 표시되는 이름", example: "그림자 습격자" },
  tags: { desc: "이름 아래 태그. 쉼표(,)로 구분", example: "인간, 악의" },
  level: { desc: "레벨 (1~99 숫자)", example: "3" },
  attack: { desc: "공격치. 2 처럼 입력해도 +2 로 가져옵니다", example: "+2" },
  guard: { desc: "방어치. 2 처럼 입력해도 +2 로 가져옵니다", example: "+1" },
  desc: { desc: "카드 중앙 묘사 (셀 안에서 Alt+Enter 로 줄바꿈)", example: "어둠 속에서 모습을 드러낸다." },
  effect: { desc: "카드 하단 효과 (셀 안에서 Alt+Enter 로 줄바꿈)", example: "피해를 입으면 즉시 1칸 이동한다." },
};

const TYPE_GUIDES = {
  threat: {
    tAttr: { desc: "속성 (공격 / 술식)", example: "공격" },
    tDice: { desc: "판정 (무용 / 기술 / 두뇌 / 영력 / 애정 / 일상)", example: "기술" },
    tDamage: { desc: "위력 (1d6, 2d6+1 형식)", example: "1d6" },
    hp: { desc: "최대 내구도", example: "4" },
  },
  monster: {
    mAttr: { desc: "속성 (적 / 청 / 녹 / 백 / 흑)", example: "적" },
    hp: { desc: "최대 생명력", example: "10" },
  },
};

// xlsx 모듈 캐시 (동적 import 결과를 재사용)
let xlsxPromise = null;

function loadXlsx() {
  if (!xlsxPromise) {
    xlsxPromise = import(/* webpackChunkName: "xlsx" */ "xlsx").then((mod) => mod.default || mod);
  }
  return xlsxPromise;
}

/**
 * 데이터 시트(헤더 + 샘플 행)와 작성 안내 시트를 담은 워크북 생성
 */
function buildWorkbook(XLSX, type) {
  const cfg = getCardTypeConfig(type);
  const columns = buildColumns(type);

  // 1) 데이터 시트: 첫 줄이 헤더(컬럼명), 이후가 카드 데이터
  const dataRows = [
    columns.map((column) => column.title),
    ...(SAMPLE_ROWS[type] || []).map((row) =>
      columns.map((column) => (row[column.field] == null ? "" : String(row[column.field])))
    ),
  ];
  const dataSheet = XLSX.utils.aoa_to_sheet(dataRows);
  dataSheet["!cols"] = columns.map((column) => ({
    wch: column.field === "desc" || column.field === "effect" ? 40 : Math.max(10, column.title.length * 3),
  }));

  // 2) 작성 안내 시트 (가져오기에서는 사용되지 않음)
  const guideRows = [
    ["컬럼명", "설명", "예시"],
    ...columns.map((column) => {
      const guide = {
        ...(COLUMN_GUIDES[column.field] || {}),
        ...((TYPE_GUIDES[type] || {})[column.field] || {}),
      };
      return [column.title, guide.desc || "", guide.example || ""];
    }),
    [],
    ["※ 첫 줄(컬럼명)은 수정하지 마세요.", "", ""],
    ["※ 공격치/방어치는 부호가 없으면 +를 붙여 가져옵니다 (0, 음수는 그대로).", "", ""],
    ["※ 필수 값이 비어 있으면 카드 다운로드 시 안내 창이 표시됩니다.", "", ""],
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet["!cols"] = [{ wch: 16 }, { wch: 50 }, { wch: 26 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, dataSheet, cfg.label);
  XLSX.utils.book_append_sheet(wb, guideSheet, "작성 안내");
  return wb;
}

/**
 * 샘플 양식을 브라우저에서 파일로 저장
 * @param {"threat"|"monster"} type 카드 종류
 * @param {string} [fileName] 저장 파일명 (생략 시 "위협 카드_샘플.xlsx")
 */
export async function downloadXlsxTemplate(type, fileName) {
  const XLSX = await loadXlsx();
  const wb = buildWorkbook(XLSX, type);
  XLSX.writeFile(wb, fileName || `${getCardTypeConfig(type).label}_샘플.xlsx`);
}

/**
 * 샘플 양식을 ArrayBuffer 로 생성 (검증/미리보기용)
 */
export async function buildXlsxTemplateBuffer(type) {
  const XLSX = await loadXlsx();
  return XLSX.write(buildWorkbook(XLSX, type), { bookType: "xlsx", type: "array" });
}

/**
 * 시트 2차원 배열 -> 그리드 행 데이터
 * 헤더를 "컬럼명"(이름, 내구도 …)으로 매칭하며 필드명(name, hp …) 표기도 허용한다.
 * @param {Array<Array<*>>} matrix 시트 값 (첫 줄 = 헤더)
 * @param {"threat"|"monster"} type 카드 종류
 */
export function rowsFromMatrix(matrix, type) {
  const columns = buildColumns(type);

  // 컬럼명/필드명 -> 필드명
  const fieldByHeader = {};
  columns.forEach((column) => {
    fieldByHeader[column.title] = column.field;
    fieldByHeader[column.field] = column.field;
  });

  const rows = (matrix || []).filter(
    (cells) => Array.isArray(cells) && cells.some((value) => String(value).trim() !== "")
  );
  if (!rows.length) return [];

  const fields = rows[0].map((header) => fieldByHeader[String(header).trim()] || null);

  return rows.slice(1).map((cells) => {
    const row = {};
    fields.forEach((field, index) => {
      if (!field) return;
      // 그리드와 동일한 규칙으로 정화 (레벨은 숫자만, 위력은 d 포함 등)
      const sanitized = sanitizeValue(field, String(cells[index] == null ? "" : cells[index]).trim());
      // 공격치/방어치는 엑셀이 "+2"를 2로 바꿔 저장하므로 부호를 되살린다
      row[field] = normalizeSignedStat(field, sanitized);
    });
    return row;
  });
}

/**
 * 엑셀 파일(ArrayBuffer) -> 그리드 행 데이터 (첫 번째 시트만 사용)
 * @param {ArrayBuffer|Uint8Array} data 파일 내용
 * @param {"threat"|"monster"} type 카드 종류
 */
export async function rowsFromXlsx(data, type) {
  const XLSX = await loadXlsx();
  const wb = XLSX.read(data, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];

  const matrix = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
    header: 1,
    raw: false, // 숫자/날짜를 화면 표시 문자열로 변환 (3 -> "3")
    defval: "",
    blankrows: false,
  });

  return rowsFromMatrix(matrix, type);
}
