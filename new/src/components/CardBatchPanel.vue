<template>
  <section class="px-5 pb-8">
    <!-- 그리드 도구 -->
    <div class="flex flex-wrap items-center gap-2 mb-3">
      <span class="font-bold text-lg text-slate-800">{{ config.label }}</span>
      <span class="text-slate-500 text-sm">({{ rows.length }}행)</span>
      <span class="flex-1"></span>
      <button class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm px-3 py-1.5 rounded-lg"
        @click="gridRef && gridRef.addRow()"
      >
        행 추가
      </button>
      <button class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm px-3 py-1.5 rounded-lg"
        @click="gridRef && gridRef.deleteSelected()"
      >
        선택 삭제
      </button>
      <button
        class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm px-3 py-1.5 rounded-lg"
        @click="saveXlsxTemplate"
      >
        엑셀 양식 다운로드
      </button>
      <button
        class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm px-3 py-1.5 rounded-lg"
        @click="fileInput && fileInput.click()"
      >
        엑셀 가져오기
      </button>
      <input ref="fileInput" type="file" accept=".xlsx,.xls" class="hidden" @change="onFileChange" />

      <p class="w-full text-xs text-slate-500 mt-1">
        「엑셀 양식 다운로드」로 받은 샘플 파일의 <b>첫 줄(컬럼명)은 그대로 두고</b> 값을 채운 뒤
        「엑셀 가져오기」로 불러오면 됩니다. (헤더는 컬럼명으로 자동 매칭되며, 첫 번째 시트만 읽습니다)
        <br />
        엑셀에서 <b>공격치/방어치를 2 처럼 입력해도 +2 로 가져옵니다.</b>
      </p>
    </div>

    <!-- 카드 종류에 맞춘 그리드 -->
    <ThreatCardGrid
      ref="gridRef"
      :card-type="cardType"
      :height="gridHeight"
      @update:rows="onRowsUpdate"
    />

    <!-- 규격 선택 + 다운로드/인쇄 -->
    <CardBatchDownload
      class="mt-5"
      :card-type="cardType"
      :rows="rows"
      :default-format="defaultFormat"
    />
  </section>
</template>

<script setup>
import { computed, ref } from "vue";
import ThreatCardGrid from "./ThreatCardGrid.vue";
import CardBatchDownload from "./CardBatchDownload.vue";
import { getCardTypeConfig } from "@/constants/cardTypes";
import { downloadXlsxTemplate, rowsFromXlsx } from "@/utils/xlsxTemplate";

const props = defineProps({
  // 카드 종류 (threat = 위협 / monster = 괴물)
  cardType: {
    type: String,
    required: true,
  },
  // 그리드 높이
  gridHeight: {
    type: String,
    default: "480px",
  },
  // 카드 이미지 형식 기본값
  defaultFormat: {
    type: String,
    default: "png",
  },
});

const config = computed(() => getCardTypeConfig(props.cardType));

// 그리드에서 편집된 데이터 (다운로드/인쇄의 원본)
const rows = ref([]);

const gridRef = ref(null);
const fileInput = ref(null);

// 카드 종류별 엑셀 샘플 양식 다운로드 (데이터 시트 + 작성 안내 시트)
async function saveXlsxTemplate() {
  try {
    await downloadXlsxTemplate(props.cardType, `${config.value.label}_샘플.xlsx`);
  } catch (e) {
    console.error("[xlsx template]", e);
    window.alert("엑셀 양식을 만들지 못했습니다.");
  }
}

// 엑셀 파일 가져오기 (헤더를 컬럼명으로 매칭해 그리드 데이터 교체)
async function onFileChange(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = ""; // 같은 파일을 다시 선택해도 동작하도록 초기화

  if (!file) return;

  try {
    const imported = await rowsFromXlsx(await file.arrayBuffer(), props.cardType);

    if (!imported.length) {
      window.alert("엑셀에서 읽을 수 있는 데이터가 없습니다. 첫 줄의 컬럼명을 확인해 주세요.");
      return;
    }

    if (gridRef.value) {
      gridRef.value.setJson(imported);
      rows.value = gridRef.value.getJson();
    }
  } catch (e) {
    console.error("[xlsx import]", e);
    window.alert("엑셀 파일을 읽지 못했습니다. 양식 다운로드로 받은 파일을 사용해 주세요.");
  }
}

// 그리드에서 편집된 행 데이터를 동기화 (script setup 의 ref 는 템플릿에서 .value 로 대입)
function onRowsUpdate(newRows) {
  rows.value = newRows;
}

// 그리드의 모든 행 삭제 (탭 상단 "그리드 초기화" 버튼에서 호출)
function clearRows() {
  if (gridRef.value) {
    gridRef.value.clearRows();
  }
  rows.value = [];
}

// 부모(탭)에서 ref 로 접근할 수 있도록 노출
defineExpose({ clearRows });
</script>
