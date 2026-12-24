// 국토교통부 아파트 매매 실거래가 (공공데이터포털 RTMSDataSvcAptTrade)
// 서울 25개 구 + 경기 시군구 + 인천 구·군의 전용 83~86㎡ 거래만 저장한다 (국평 TOP 10, 신고가 판단, 지역별 국평 중위가용).
import { createHash } from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import { db, env, get, setStatus, sleep, todayKST, addMonths } from '../lib';

const URL = 'https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade';

export const SEOUL_CODES: Record<string, string> = {
  '11110': '종로구', '11140': '중구', '11170': '용산구', '11200': '성동구', '11215': '광진구', '11230': '동대문구', '11260': '중랑구', '11290': '성북구', '11305': '강북구', '11320': '도봉구', '11350': '노원구', '11380': '은평구', '11410': '서대문구', '11440': '마포구', '11470': '양천구', '11500': '강서구', '11530': '구로구', '11545': '금천구', '11560': '영등포구', '11590': '동작구', '11620': '관악구', '11650': '서초구', '11680': '강남구', '11710': '송파구', '11740': '강동구',
};
// 행정구역 개편(부천 구 부활, 화성 구 설치)에 대비해 옛 코드와 새 코드를 함께 둔다. 빈 응답은 무시된다.
export const GG_CODES: Record<string, string> = {
  '41111': '수원시 장안구', '41113': '수원시 권선구', '41115': '수원시 팔달구', '41117': '수원시 영통구', '41131': '성남시 수정구', '41133': '성남시 중원구', '41135': '성남시 분당구', '41150': '의정부시', '41171': '안양시 만안구', '41173': '안양시 동안구', '41190': '부천시', '41192': '부천시 원미구', '41194': '부천시 소사구', '41196': '부천시 오정구', '41210': '광명시', '41220': '평택시', '41250': '동두천시', '41271': '안산시 상록구', '41273': '안산시 단원구', '41281': '고양시 덕양구', '41285': '고양시 일산동구', '41287': '고양시 일산서구', '41290': '과천시', '41310': '구리시', '41360': '남양주시', '41370': '오산시', '41390': '시흥시', '41410': '군포시', '41430': '의왕시', '41450': '하남시', '41461': '용인시 처인구', '41463': '용인시 기흥구', '41465': '용인시 수지구', '41480': '파주시', '41500': '이천시', '41550': '안성시', '41570': '김포시', '41590': '화성시', '41591': '화성시 만세구', '41593': '화성시 효행구', '41595': '화성시 병점구', '41597': '화성시 동탄구', '41610': '광주시', '41630': '양주시', '41650': '포천시', '41670': '여주시', '41800': '연천군', '41820': '가평군', '41830': '양평군',
};

// 2026.7 개편 뒤 코드. 옛 중구(28110)·동구(28140)·서구(28260)는 과거 거래까지 새 코드로 옮겨져 빈 응답이 온다.
export const IC_CODES: Record<string, string> = {
  '28125': '제물포구', '28155': '영종구', '28177': '미추홀구', '28185': '연수구', '28200': '남동구', '28237': '부평구', '28245': '계양구', '28275': '서해구', '28290': '검단구', '28710': '강화군', '28720': '옹진군',
};

const AREA_MIN = 83, AREA_MAX = 86;
const parser = new XMLParser({ ignoreAttributes: true, parseTagValue: false });

type Item = Record<string, string>;
async function fetchMonth(key: string, lawd: string, ymd: string): Promise<Item[]> {
  const out: Item[] = [];
  for (let page = 1; page <= 20; page++) {
    const xml = await get(`${URL}?serviceKey=${key.includes('%') ? key : encodeURIComponent(key)}&LAWD_CD=${lawd}&DEAL_YMD=${ymd}&pageNo=${page}&numOfRows=1000`, { label: `실거래 ${lawd} ${ymd}` });
    const j = parser.parse(xml);
    const code = j?.response?.header?.resultCode ?? j?.OpenAPI_ServiceResponse?.cmmMsgHeader?.returnReasonCode;
    if (code && !['00', '000'].includes(String(code))) {
      const msg = j?.response?.header?.resultMsg ?? j?.OpenAPI_ServiceResponse?.cmmMsgHeader?.returnAuthMsg ?? code;
      throw new Error(`실거래 API 오류: ${msg}`);
    }
    let items = j?.response?.body?.items?.item ?? [];
    if (!Array.isArray(items)) items = [items];
    out.push(...items);
    const total = +(j?.response?.body?.totalCount ?? 0);
    if (out.length >= total || items.length < 1000) break;
  }
  return out;
}

const num = (s: string | undefined) => (s == null ? NaN : +String(s).replace(/,/g, '').trim());

const collected = new Set<string>(); // 이번 실행에서 이미 받은 시군구 (마지막 재시도 때 건너뛴다)

/** opts는 일회성 보충용(예: 새로 넣은 지역만 몇 달치). 매일 실행은 인자 없이 부른다. */
export async function collectMolit(backfill: boolean, opts: { only?: string; months?: number } = {}) {
  const key = env('DATA_GO_KR_API_KEY');
  const today = todayKST();
  const months = opts.months ?? (backfill ? 24 : 2); // 신고 기한 30일 → 이번 달과 지난달을 매일 다시 받는다
  const yms = [...Array(months)].map((_, i) => addMonths(today.slice(0, 7), -i).replace('-', ''));
  const codes = { ...Object.fromEntries(Object.entries(SEOUL_CODES).map(([k, v]) => [k, `서울 ${v}`])), ...Object.fromEntries(Object.entries(GG_CODES).map(([k, v]) => [k, `경기 ${v}`])), ...Object.fromEntries(Object.entries(IC_CODES).map(([k, v]) => [k, `인천 ${v}`])) };
  if (opts.only) for (const [k, v] of Object.entries(codes)) if (!v.startsWith(opts.only)) delete codes[k as keyof typeof codes];
  let calls = 0, saved = 0;
  try {
    for (const [lawd, region] of Object.entries(codes)) {
      if (collected.has(lawd)) continue;
      const rows: any[] = [];
      for (const ymd of yms) {
        const items = await fetchMonth(key, lawd, ymd);
        calls++;
        for (const it of items) {
          const area = num(it.excluUseAr);
          if (!(area >= AREA_MIN && area <= AREA_MAX)) continue;
          const deal = `${it.dealYear}-${String(it.dealMonth).padStart(2, '0')}-${String(it.dealDay).padStart(2, '0')}`;
          const amount = num(it.dealAmount);
          const apt = String(it.aptNm ?? '').trim();
          const id = createHash('sha1').update([lawd, apt, it.aptDong ?? '', it.floor ?? '', area, deal, amount].join('|')).digest('hex').slice(0, 24);
          rows.push({ id, lawd_cd: lawd, region, umd: it.umdNm?.trim() ?? null, apt, area, floor: Number.isFinite(num(it.floor)) ? num(it.floor) : null, amount, deal_date: deal, canceled: String(it.cdealType ?? '').trim() === 'O', updated_at: new Date().toISOString() });
        }
        await sleep(60);
      }
      if (rows.length) {
        // 처음 본 거래만 넣는다(이미 있으면 건너뜀 → first_seen 유지). 해제 거래는 canceled만 갱신.
        const uniq = [...new Map(rows.map((r) => [r.id, r])).values()];
        for (let i = 0; i < uniq.length; i += 500) {
          const chunk = uniq.slice(i, i + 500).map((r) => ({ ...r, first_seen: backfill ? r.deal_date : today }));
          const { data, error } = await db().from('trades').upsert(chunk, { onConflict: 'id', ignoreDuplicates: true }).select('id');
          if (error) throw new Error(`trades 저장 실패: ${error.message}`);
          saved += data?.length ?? 0;
        }
        const cancel = uniq.filter((r) => r.canceled).map((r) => r.id);
        for (let i = 0; i < cancel.length; i += 100) {
          const { error } = await db().from('trades').update({ canceled: true, updated_at: new Date().toISOString() }).in('id', cancel.slice(i, i + 100));
          if (error) throw new Error(`trades 해제 갱신 실패: ${error.message}`);
        }
      }
      collected.add(lawd);
    }
    await setStatus('molit', '국토부 아파트 매매 실거래', true, `호출 ${calls}회 · 신규 ${saved}건 (전용 ${AREA_MIN}~${AREA_MAX}㎡)`, today);
  } catch (e) {
    await setStatus('molit', '국토부 아파트 매매 실거래', false, (e as Error).message);
    throw e;
  }
  return [`실거래 호출 ${calls}회, 신규 ${saved}건`];
}
