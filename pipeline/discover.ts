// 키를 받은 뒤 한 번 돌려 통계표 ID를 확인한다: npm run pipeline:discover
// 찾은 ID가 맞으면 그대로 두고(이름으로 자동 선택), 틀리면 출력된 ID를 .env.local의 RONE_TBL_* / KOSIS_TBL_*에 넣는다.
import { has, getJson } from './lib';
import { listTables, resolveTable, RONE_TABLES } from './sources/rone';

async function main() {
  if (has('RONE_API_KEY')) {
    const all = await listTables();
    console.log(`R-ONE 통계표 ${all.length}개`);
    for (const t of RONE_TABLES) {
      const id = await resolveTable(t);
      console.log(`\n[${t.label}] 선택: ${id ?? '없음'}`);
      const kw = t.cycle === 'WK' ? /^\(주\).*아파트/ : /^\(월\).*아파트/;
      all.filter((r) => r.DTACYCLE_CD === t.cycle && kw.test(r.STATBL_NM)).slice(0, 40).forEach((r) => console.log(`  ${r.STATBL_ID}  ${r.STATBL_NM} (${r.DATA_END_YY})`));
    }
  } else console.log('RONE_API_KEY 없음');

  if (has('KOSIS_API_KEY')) {
    for (const q of ['미분양주택현황', '주택건설 인허가실적']) {
      const j = await getJson(`https://kosis.kr/openapi/statisticsSearch.do?method=getList&apiKey=${process.env.KOSIS_API_KEY}&searchNm=${encodeURIComponent(q)}&orgId=116&format=json&jsonVD=Y&resultCount=20`).catch((e) => ({ err: e.message }));
      console.log(`\n[KOSIS ${q}]`);
      (Array.isArray(j) ? j : [j]).slice(0, 20).forEach((r: any) => console.log(`  ${r.TBL_ID ?? ''}  ${r.TBL_NM ?? JSON.stringify(r).slice(0, 160)}`));
    }
  } else console.log('KOSIS_API_KEY 없음');
}
main();
