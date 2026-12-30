// 세미나 신청 때 받은 답을 센 숫자 (CLS-130). 이름 · 이메일은 두지 않고 명수만 둔다. 시험 답과 중복 신청은 뺐다
export type CountRow = [label: string, count: number];
export const PRE_SURVEY: Record<string, { title: string; rows: CountRow[] }[]> = {
  'yuko-azit/2026-12-30': [
    { title: '어떤 분들이 신청했나요?', rows: [['강사, 교육', 14], ['IT, AI 직무', 6], ['취업 준비생', 6], ['프리랜서, 사업자', 3], ['비IT 직무', 3], ['학생', 1]] },
    { title: 'AI를 얼마나 쓰고 있나요?', rows: [['거의 매일', 17], ['업무에 활용 중', 10], ['가끔', 6]] },
  ],
};
