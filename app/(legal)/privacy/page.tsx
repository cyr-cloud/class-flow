import type { Metadata } from 'next';
import { MIN_SIGNUP_AGE, OPERATOR, PRIVACY_VERSION } from '@/lib/legal/documents';
import LegalDoc, { Section } from '../LegalDoc';

export const metadata: Metadata = { title: '개인정보처리방침 — ClassFlow' };

const cell = 'border border-line px-3 py-2 align-top';

// 개인정보처리방침 초안 (LEGAL-01·02·14·16·23). LEGAL-23(내 강의실) 계정 저장 문구는 CLS-43b와 함께 넣음(초안 docs/legal/LEGAL-23-privacy-draft.md). 실제 DB 규칙(202611200001~202612020014)과 마을 서버(chat-server)에 맞춰 적었다. 확정·전문가 검토 전.
export default function PrivacyPage() {
  return (
    <LegalDoc title="개인정보처리방침" version={PRIVACY_VERSION} draft={PRIVACY_VERSION.endsWith('-draft')}>
      <Section title="1. 모으는 정보와 쓰는 곳">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead><tr className="bg-cream text-ink"><th className={cell}>언제</th><th className={cell}>무엇을</th><th className={cell}>왜</th><th className={cell}>언제까지</th></tr></thead>
            <tbody>
              <tr><td className={cell}>로그인</td><td className={cell}>구글·네이버가 주는 이메일, 이름(별명), 계정 식별값, 로그인 시각</td><td className={cell}>본인 확인, 로그인 유지</td><td className={cell}>탈퇴할 때까지</td></tr>
              <tr><td className={cell}>가입</td><td className={cell}>닉네임, 만 {MIN_SIGNUP_AGE}세 이상 확인·약관·처리방침 동의 기록(판·시각)</td><td className={cell}>결과물·댓글에 이름 표시, 동의 증거</td><td className={cell}>탈퇴할 때까지</td></tr>
              <tr><td className={cell}>강사 신청</td><td className={cell}>직접 적은 실명, 강의 분야, 소속·하고 싶은 말(선택), 신청 시각과 심사 결과</td><td className={cell}>강사 승인 심사(본인 확인). 운영자만 봐요</td><td className={cell}>탈퇴할 때까지</td></tr>
              <tr><td className={cell}>결과물·댓글</td><td className={cell}>올린 이미지·영상·링크·제목·소개, 댓글, 좋아요</td><td className={cell}>다른 사람에게 보여 주기</td><td className={cell}>지울 때까지(지운 결과물은 30일 뒤 완전 삭제, 안 쓰이는 이미지·영상은 하루 뒤 삭제)</td></tr>
              <tr><td className={cell}>친구 초대</td><td className={cell}>내 초대 코드, 어느 코드로 가입했는지, 받은 시각</td><td className={cell}>초대한 사람과 가입한 사람에게 발자국 주기, 여러 번 받는 것 막기, 어느 홍보 글을 보고 왔는지 세기(초대한 사람에게는 온 친구의 수만 보여요)</td><td className={cell}>탈퇴할 때까지</td></tr>
              <tr><td className={cell}>신고·운영</td><td className={cell}>신고 사유·내용, 업로드 정지 기록</td><td className={cell}>문제 콘텐츠 처리, 도배 방지</td><td className={cell}>처리한 날부터 1년(신고한 사람이 탈퇴하면 그 신고는 바로 삭제)</td></tr>
              <tr><td className={cell}>서비스 발사대</td><td className={cell}>올린 서비스의 이름·주소·화면·소개, 함께 만든 사람 표시, 써 본 후기, 고친 기록, 연료, 신고 기록(신고한 사람)</td><td className={cell}>서비스 소개와 후기 보여 주기(<b>닉네임과 함께 가입하지 않은 사람에게도 보여요</b>), 연료 계산, 신고 처리</td><td className={cell}>지울 때까지(지운 서비스는 30일 뒤 완전히 삭제), 신고 기록은 1년. 탈퇴하면 함께 삭제</td></tr>
              <tr><td className={cell}>실시간 수업</td><td className={cell}>수업에 들어갈 때 적은 이름(실명 아니어도 됨), 참여자 식별값, 퀴즈·투표 응답, 채팅, 실습 결과물(글·이미지), 칭찬 뽑기 결과(이름·상품·뽑은 시각)</td><td className={cell}>수업 진행, 수업 뒤 다시 보기, 강사의 학생별 정리, 참여 랭킹(강사가 켠 수업에서만 — 적은 이름·참여 점수, 로그인한 회원은 마을 대표 캐릭터 얼굴이 같은 수업 참여자에게 보여요), 칭찬 뽑기(강사가 열었을 때만 — 뽑힌 학생의 이름과 결과가 같은 수업 참여자에게 보여요)와 선물 전달 확인</td><td className={cell}>수업을 마지막으로 쓴 날부터 1년(채팅은 쓴 날부터 1년)</td></tr>
              <tr><td className={cell}>수업 사후 설문</td><td className={cell}>만족도 점수, 도움이 된 내용·아쉬운 점·듣고 싶은 주제, 보낸 시각. 이름·계정은 받지 않아요. 유코의 아지트 세미나처럼 설문에 이메일 칸이 있으면 이메일과 소식 받기 여부도 받아요. 설문을 보냈다는 표시는 내 브라우저 쿠키에 1년 동안 남아요</td><td className={cell}>다음 수업 준비, 설문을 보낸 사람에게 이메일을 뺀 결과 보여 주기, 이름 없이 후기로 소개, 설문을 보낸 사람에게 수업 자료 열기, 안내 메일 한 통 보내기, 소식 받기를 고른 사람에게 다음 세미나 소식 보내기. 답은 그 수업의 강사와 운영자만 봐요</td><td className={cell}>강사가 그 차시를 지울 때까지. 이메일은 지워 달라고 하면 바로 지워요</td></tr>
              <tr><td className={cell}>팀 프로젝트 팀 페이지</td><td className={cell}>로그인한 계정과 팀의 연결, 팀에서 쓰는 이름(실명 아니어도 됨), 팀 이름과 팀 아이콘으로 올린 그림, 팀원이 적은 글과 주소(팀원 소개, 일일 보고서, 산출물), 강사가 팀에 남긴 피드백, 마지막으로 고친 사람 이름과 시각</td><td className={cell}>팀 프로젝트 진행, 팀원끼리 같이 쓰기, 강사의 진행 확인, 주간 참여 랭킹의 팀 묶기. 팀 글은 <b>같은 팀과 그 수업의 강사, 운영자만</b> 보고, 팀 이름과 아이콘, 인원은 같은 과정 화면에 보여요</td><td className={cell}>강사가 그 팀이나 기간, 과정을 지울 때까지. 팀에서 나가거나 탈퇴하면 팀원 명단에서 바로 빠지고, 팀이 함께 쓴 글과 고친 사람 이름은 팀에 남아요. 내가 쓴 부분은 지워 달라고 하면 지워요</td></tr>
              <tr><td className={cell}>내 강의실(로그인 저장)</td><td className={cell}>로그인한 상태로 실시간 수업에 참여하거나 마이페이지에서 「이 브라우저 기록 가져오기」를 누를 때: 내 계정과 수업의 연결(수업 코드·제목, 처음·마지막 참여 시각, 그 수업에서 쓴 참여자 식별값, 수업에서 적은 이름)</td><td className={cell}>다른 기기에서 로그인해도 마이페이지 「내 강의실」에서 지난 수업의 교안·내 답·내 결과물을 다시 보기. 강사에게는 보이지 않아요</td><td className={cell}>「목록에서 지우기」를 누르거나 탈퇴할 때까지. 마지막으로 참여한 날부터 1년이 지나면 지워요</td></tr>
              <tr><td className={cell}>같이 공부하기 마을</td><td className={cell}>닉네임, 대표 캐릭터와 입은 의상, 접속해 있는 동안의 위치·움직임·표정, 마을 대화와 귓속말</td><td className={cell}>다른 사람에게 내 캐릭터를 보여 주고 대화 전하기, 접속자 목록</td><td className={cell}>위치·대화·귓속말은 그 순간 마을에 있는 사람에게 전하기만 하고 저장하지 않아요(나가면 사라져요)</td></tr>
              <tr><td className={cell}>발자국·레벨·캐릭터</td><td className={cell}>출석한 날, 강아지 퀴즈 정답 여부, 퀴즈 대결 상대·결과·쓴 답, 꼬마 AI를 잡은 기록, 발자국 선물(보낸 사람·받은 사람·수), 선물상자 결과, 발자국 상점에서 산 의상·캐릭터, 훈련장에서 푼 문제·단계(정답을 봤는지 포함), 마을에서 집중한 시각과 시간(분), 가진 캐릭터·의상, 발자국 내역</td><td className={cell}>발자국·경험치·레벨 계산, 명예의 전당·레벨 랭킹 순위, 캐릭터·의상 지급, 부정 방지</td><td className={cell}>탈퇴할 때까지(대결에 쓴 답은 하루 뒤 지움)</td></tr>
              <tr><td className={cell}>명예의 전당</td><td className={cell}>이번 달 참여 경험치·꼬마 AI 잡은 횟수·대결 승리 수·집중한 시간(분)·해결한 사건 점수(난이도, 틀린 답·힌트 수)로 정한 부문별 상위 3명의 <b>닉네임과 수치</b></td><td className={cell}>마을 게시판에 모두에게 보여 주기, 매달 부문 1~3위에게 발자국(1위 1,000 · 2위 500 · 3위 300)과 축하 알림</td><td className={cell}>매달 1일에 새로 셈해요(따로 순위표를 보관하지 않아요). 운영자는 빠져요</td></tr>
              <tr><td className={cell}>레벨 랭킹</td><td className={cell}>지금까지 쌓은 경험치로 정한 순위 상위 50명의 <b>닉네임 · 레벨 · 경험치 · 마을 대표 캐릭터 얼굴</b>, 내 등수, 랭킹에서 숨겼는지 여부</td><td className={cell}>로그인한 회원끼리 보여 주기(사이트 「레벨 랭킹」), 내 등수는 나에게만. 마이페이지에서 숨기면 순위에서 빠져요</td><td className={cell}>따로 순위표를 보관하지 않고 발자국 기록으로 그때그때 계산해요(숨기기 설정은 탈퇴할 때까지). 운영자는 빠져요</td></tr>
              <tr><td className={cell}>우편함(의견·버그 신고)</td><td className={cell}>종류, 쓴 내용, 닉네임, 직접 고른 경우 브라우저 종류·화면 크기, 붙인 화면 캡처(3장까지)</td><td className={cell}>버그 고치기와 의견 처리. 운영자만 봐요</td><td className={cell}>처리가 끝난 날부터 1년(탈퇴하면 바로 지워요)</td></tr>
              <tr><td className={cell}>마을 전광판</td><td className={cell}>신청한 유튜브 영상의 주소·제목, 신청한 사람의 닉네임</td><td className={cell}>마을에서 함께 듣기(신청자 이름이 목록에 보여요)</td><td className={cell}>최근 10곡까지 마을 서버에 남고, 새 곡이 들어오면 오래된 곡부터 지워요</td></tr>
              <tr><td className={cell}>마을 얼굴 낙서</td><td className={cell}>「그림으로 말해요」에서 꼴등 얼굴에 친구들이 그린 낙서</td><td className={cell}>마을에서 그 캐릭터 얼굴에 보여 주기</td><td className={cell}>마을 서버에 최대 6시간 남고, 그 사람이 새 판에 참여하면 먼저 지워요</td></tr>
              <tr><td className={cell}>마을 사진관</td><td className={cell}>직접 찍어 올린 마을 화면 사진(화면에 보이던 다른 회원의 캐릭터·닉네임·말풍선이 함께 담길 수 있어요), 한 줄 설명, 찍은 곳, 올린 사람의 닉네임, 올린 시각, 신고 기록(신고한 사람·이유)</td><td className={cell}>마을 회원끼리 사진 보기(올린 사람 닉네임이 보여요), 신고 처리</td><td className={cell}>올린 사람이 지우거나 탈퇴할 때까지(운영자가 지울 수도 있어요)</td></tr>
              <tr><td className={cell}>야시장 입점과 예약</td><td className={cell}>신청한 그림, 물건 이름과 설명, 브랜드 이름과 소개, 로고, 확인 결과와 이유, 예약한 물건과 쓰고 받은 발자국</td><td className={cell}>신청 확인, 물건 만들기와 보내기, 환불, 만든 사람 표시(<b>브랜드 이름, 소개, 로고, 승인된 물건, 예약한 사람 수가 마을 회원에게 보여요.</b> 실명과 이메일은 보이지 않아요)</td><td className={cell}>탈퇴할 때까지. 예약받은 물건의 그림과 브랜드 이름은 누가 만들었는지 연결을 끊고 남겨요</td></tr>
              <tr><td className={cell}>마을 집</td><td className={cell}>빌린 집과 등급, 입주한 날·월세를 낸 기간·낸 주 수, 마당에 둔 드래곤·신수, 직접 쓴 한 줄 인사말, 룸메이트와 룸메 구하는 글, 집을 비운 기록(날짜·이유), 인사말 신고 기록(신고한 사람)</td><td className={cell}>집 빌려주기·월세 계산·미납 시 비우기, 문패와 이름표에 집주인 표시(<b>닉네임·집 등급·인사말이 마을 회원에게 보여요</b>), 신고 처리</td><td className={cell}>집을 비우거나 탈퇴할 때까지. 집을 비운 기록은 탈퇴할 때까지, 인사말 신고는 인사말을 고치거나 지우면 바로 삭제</td></tr>
              <tr><td className={cell}>내 기기에 남는 것</td><td className={cell}>참여한 수업의 코드·제목·시각, 참여자 식별값, 채팅 이름, 마을에서 차단한 닉네임, 음악 켜기·소리 크기, 확대 비율, 마지막으로 본 레벨(브라우저 저장소)</td><td className={cell}>마이페이지 「내 강의실」에서 지난 수업 다시 보기, 마을 설정 기억</td><td className={cell}>브라우저에서 지우거나 「내 강의실」에서 목록을 지울 때까지. 이 목록 자체는 운영자에게 저장하지 않아요. 「내 강의실」을 열 때만 그 수업의 참여자 식별값을 보내 내 답·결과물을 찾아 오고, 보낸 값은 따로 남기지 않아요</td></tr>
            </tbody>
          </table>
        </div>
        <p><b className="text-ink">참여 랭킹</b> — 실시간 수업에서 강사가 랭킹을 켜 두면, 퀴즈·설문에 답하거나 실습 결과물을 올린 학생의 <b className="text-ink">수업에서 적은 이름과 참여 점수</b>가 같은 수업의 강사·학생·발표 화면에 보여요. 로그인한 회원은 이름 옆에 마을 대표 캐릭터 얼굴이 함께 보여요. 이름을 적지 않으면 랭킹에 오르지 않고, 실명 대신 별명을 써도 돼요. 강사는 녹화 강의처럼 보이면 안 되는 수업에서 랭킹을 끌 수 있고, 끄면 모든 화면에서 사라져요. 랭킹은 따로 저장하지 않고 그 수업의 기록(1번 「실시간 수업」)으로 그때그때 계산해요.</p>
        <p><b className="text-ink">칭찬 뽑기</b> — 실시간 수업에서 강사가 뽑기를 열면, 수업에서 이름을 적은 학생 중 강사가 고르거나 무작위로 뽑은 학생의 <b className="text-ink">수업에서 적은 이름과 뽑기 결과(상품 또는 꽝)</b>가 같은 수업의 강사·학생·발표 화면에 보여요. 이름은 강사가 다음 학생으로 넘기거나 뽑기를 닫으면 학생 화면에서 사라져요. 지난 기록(이름·상품·뽑은 시각)은 강사만 볼 수 있고, 선물을 전할 사람을 확인하는 데만 써요. 이 기록은 그 수업의 기록(1번 「실시간 수업」)과 함께 보관하고, 강사가 「학생 기록 모두 지우기」를 누르면 바로 지워요. 이름을 적지 않으면 뽑기 명단에 오르지 않고, 실명 대신 별명을 써도 돼요. 이름이 뽑히는 것을 원하지 않으면 강사에게 말해 주세요. 선물은 강사가 직접 보내고, 클래스플로우는 선물을 보내기 위한 연락처를 받지 않아요.</p>
        <p>강사는 자기 수업 안의 이름·응답·결과물만 봐요. 학생이 어떤 다른 수업을 들었는지, 「내 강의실」 목록은 강사에게 보이지 않아요.</p>
        <p><b className="text-ink">과정을 운영하는 기관</b> — 교육 기관·회사가 맡긴 과정이면, 그 기관이 정한 운영 담당자도 <b className="text-ink">그 과정 실시간 수업의 이름·퀴즈 응답·참여율·실습 결과물·채팅</b>을 볼 수 있어요. 그 과정 실시간 수업에 로그인해서 들어왔다면 <b className="text-ink">과정 기간(끝난 뒤 7일까지) 동안 배움 오솔길에서 날짜별로 푼 단계 수</b>도 보여요. 수업에서 이름을 적지 않았으면 닉네임으로 보여요(어떤 문제를 풀었는지, 쓴 답, 오답 노트는 보이지 않아요). 학생 관리와 수업 진행 확인을 위해서이고, 보기만 할 수 있어요. 다른 과정의 기록, 마을·발자국·캐릭터, 가입 이메일은 보이지 않아요. 담당자는 운영자가 과정마다 직접 지정하고, 과정이 끝나면 권한을 거둬요.</p>
        <p>필요 없는 정보는 받지 않아요. 결과물 사진에 개인정보가 찍히지 않게 올리기 화면에서 안내해요.</p>
      </Section>
      <Section title={`2. 만 ${MIN_SIGNUP_AGE}세 미만`}>
        <p>만 {MIN_SIGNUP_AGE}세 미만은 가입할 수 없어요. 같이 공부하기 마을·발자국·캐릭터는 가입한 회원만 쓸 수 있어요. 가입한 사실을 알게 되면 그 계정과 정보를 지워요. 가입하지 않고 강의나 결과물을 볼 때는 이름·이메일을 받지 않아요. 실시간 수업은 가입 없이 이름을 적고 참여할 수 있어요. 이때 참여한 수업은 그 브라우저에만 남고, 계정의 「내 강의실」에는 가입한 회원이 로그인했을 때만 저장돼요. 만 14세 미만이 참여하는 실시간 수업에서는 실명·연락처 대신 별명만 적도록 안내해요. 만 14세 미만을 대상으로 하는 수업은 그 수업을 여는 기관(학교·학원 등)이 보호자 동의를 받은 경우에만 열어요.</p>
      </Section>
      <Section title="3. 맡기는 곳(처리 위탁·국외 이전)">
        <ul className="list-disc pl-5">
          <li>Supabase(미국 회사) — 회원·결과물 데이터베이스와 이미지·영상 저장. 저장 위치는 서울(ap-northeast-2). 회사의 유지보수 접근이 있을 수 있어 아래 국외 이전 표에도 적어요</li>
          <li>Vercel(미국 회사) — 웹사이트 운영(접속 기록), 수업 PDF·PPT 파일 저장. 화면 서버는 주로 서울, 파일은 미국 데이터센터</li>
          <li>Cloudflare(미국 회사): 오피스 팀 통화의 소리, 카메라, 화면을 같은 팀 구역 사람에게, 실시간 수업에서 강사가 켠 소리, 카메라, 화면을 「보고 듣기」를 누른 사람에게 전달. 본인이 켠 동안에만 지나가고, ClassFlow는 녹음하거나 녹화하지 않고 저장하지 않아요</li>
          <li>Upstash — 실시간 수업 기록(이름·응답·실습 결과물) 저장. 해외 데이터센터</li>
          <li>Amazon Web Services — 수업 채팅, 같이 공부하기 마을(위치·대화 전달, 전광판 신청곡 목록), PPT 변환. 서버 위치는 서울</li>
          <li>Google(YouTube) — 마을 전광판에서 <b>같이 듣기를 켠 사람</b>의 화면에만 유튜브 공식 재생기를 띄워요. 이때 유튜브가 접속 정보(IP 주소·기기 정보)와 자기 쿠키를 받을 수 있어요(유튜브·구글의 처리방침을 따름)</li>
          <li>Anthropic(미국 회사) — 강사가 AI 기능을 쓸 때 발표자 노트, 실습 결과물의 설명·이미지, 학생 이름과 수업 활동 내용을 보내 결과를 만들어요. Anthropic은 이 정보를 AI 학습에 쓰지 않는 기업용 API로만 받아요</li>
          <li>Google(Google 애널리틱스·태그 관리자) — 방문 통계. 쿠키로 구분한 브라우저 값, 본 화면, 기기·브라우저 종류, 대략의 지역을 받아요(6번 참고)</li>
          <li>jsDelivr(파이썬 실행 파일 배포) — 마을 훈련장에서 파이썬 훈련 화면을 열 때 브라우저용 파이썬(Pyodide) 파일을 받아요. 이때 jsDelivr가 접속 정보(IP 주소·브라우저 정보)를 받을 수 있어요. 쓴 코드는 내 브라우저에서만 실행되고, 채점할 때는 실행 결과만 보내요</li>
          <li>Google(Gmail) — 설문에 이메일을 적은 사람에게 안내 메일 보내기</li>
          <li>Google·네이버 — 로그인(각 회사의 처리방침을 따름)</li>
        </ul>
        <p>위 목적 밖으로 다른 곳에 주지 않아요. 법에 따라 요청이 있을 때는 예외예요.</p>
        <p className="font-semibold text-ink">국외 이전</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead><tr className="bg-cream text-ink"><th className={cell}>받는 곳(나라)</th><th className={cell}>옮기는 정보</th><th className={cell}>언제·어떻게</th><th className={cell}>왜</th><th className={cell}>얼마나</th></tr></thead>
            <tbody>
              <tr><td className={cell}>Supabase Inc.(미국)</td><td className={cell}>회원·결과물·발자국·내 강의실 참여 기록 정보 전체(저장은 서울)</td><td className={cell}>서비스를 쓸 때마다, 암호화된 네트워크로</td><td className={cell}>데이터베이스·파일 운영</td><td className={cell}>위 1번 보관 기간과 같음</td></tr>
              <tr><td className={cell}>Vercel Inc.(미국)</td><td className={cell}>접속 기록, 수업 PDF·PPT 파일</td><td className={cell}>접속하거나 파일을 올릴 때, 암호화된 네트워크로</td><td className={cell}>웹사이트·파일 운영</td><td className={cell}>접속 기록은 Vercel 보관 기간, 파일은 수업을 지울 때까지</td></tr>
              <tr><td className={cell}>Cloudflare, Inc.(미국)</td><td className={cell}>팀 통화나 수업 방송에서 본인이 켠 소리, 카메라, 화면과 접속 주소(IP). 수업 방송을 보는 사람은 접속 주소만</td><td className={cell}>팀 통화나 수업 방송을 쓰는 동안, 암호화된 네트워크로</td><td className={cell}>같은 팀 구역이나 같은 수업 사람에게 전달</td><td className={cell}>소리와 화면은 전달만 하고 저장하지 않아요. 접속 기록은 Cloudflare 보관 기준</td></tr>
              <tr><td className={cell}>Upstash Inc.(미국)</td><td className={cell}>실시간 수업 이름·응답·실습 결과물</td><td className={cell}>수업에 참여할 때, 암호화된 네트워크로</td><td className={cell}>실시간 수업 기록</td><td className={cell}>수업을 마지막으로 쓴 날부터 1년</td></tr>
              <tr><td className={cell}>Anthropic PBC(미국)</td><td className={cell}>발표자 노트, 실습 결과물의 설명·이미지, 학생 이름(별명)과 수업 활동 내용</td><td className={cell}>강사가 AI 기능을 누를 때, 암호화된 네트워크로</td><td className={cell}>퀴즈·실습·정리 글 만들기</td><td className={cell}>결과를 만든 뒤 Anthropic의 API 보관 정책에 따라 지움</td></tr>
              <tr><td className={cell}>Google LLC(미국, Google 애널리틱스)</td><td className={cell}>쿠키로 구분한 브라우저 값, 본 화면 주소·들어온 경로, 기기·브라우저 종류, 대략의 지역</td><td className={cell}>화면을 열 때, 암호화된 네트워크로</td><td className={cell}>방문 통계</td><td className={cell}>14개월(Google 애널리틱스 보관 설정)</td></tr>
              <tr><td className={cell}>Google LLC(미국, Gmail)</td><td className={cell}>설문에 적은 이메일, 안내 메일 내용</td><td className={cell}>이메일 칸이 있는 설문을 보낼 때, 암호화된 네트워크로</td><td className={cell}>안내 메일 보내기</td><td className={cell}>메일을 지우거나 지워 달라고 할 때까지</td></tr>
              <tr><td className={cell}>Google LLC(미국, YouTube)</td><td className={cell}>IP 주소·기기 정보·유튜브 쿠키</td><td className={cell}>마을 전광판에서 같이 듣기를 켤 때</td><td className={cell}>영상 재생</td><td className={cell}>Google 처리방침에 따름</td></tr>
            </tbody>
          </table>
        </div>
        <p>국외 이전을 원하지 않으면 탈퇴하거나 해당 기능(AI 기능, 같이 듣기)을 쓰지 않으면 돼요. 방문 통계는 6번의 방법으로 거부할 수 있어요. 다만 데이터베이스·웹사이트 운영에 필요한 이전을 거부하면 서비스를 쓸 수 없어요.</p>
      </Section>
      <Section title="4. 지우는 방법">
        <p>보관 기간이 끝나거나 탈퇴하면 바로 지워요. 이미지·영상 파일은 매일 한 번 도는 정리 작업이 지워요. 백업에 남은 정보는 백업 보관 기간(최대 30일)이 지나면 함께 지워져요.</p>
      </Section>
      <Section title="5. 내 정보에 대한 권리">
        <p>내 정보를 보거나 고치거나 지워 달라고 하거나, 처리를 멈춰 달라고 할 수 있어요. 닉네임은 마이페이지에서 바꾸고, 결과물·댓글은 직접 고치거나 지울 수 있어요. 마이페이지 「내 강의실」의 수업은 「목록에서 지우기」로 이 브라우저에서 지울 수 있어요(수업 안에 남은 답·결과물은 1번 「실시간 수업」 보관 기간을 따르고, 강사에게 지워 달라고 하거나 아래 메일로 요청할 수 있어요). <b className="text-ink">마이페이지 &gt; 탈퇴하기</b>로 모든 정보를 바로 지울 수 있어요(유코스토어 구매 기록이 있으면 구매 기록과 로그인 계정은 법정 보관 기간 동안 남아요). 그 밖의 요청: <a href={`mailto:${OPERATOR.email}`} className="underline underline-offset-2 hover:text-mocha">{OPERATOR.email}</a></p>
      </Section>
      <Section title="6. 쿠키와 브라우저 저장소">
        <p>로그인을 유지하고 채팅 참여자를 구분하려고 쿠키를 써요. 수업 참여 상태와 참여한 수업 목록, 마을 설정은 브라우저 저장소에 둬요. 광고용 쿠키는 쓰지 않아요. 마을 전광판에서 같이 듣기를 켜면 유튜브 재생기가 유튜브의 쿠키를 쓸 수 있어요.</p>
        <p><b className="text-ink">방문 통계(Google Analytics)</b> — 하루에 몇 명이 들어오는지, 어떤 화면을 많이 보는지 알려고 Google 애널리틱스(구글 태그 관리자로 붙임)를 써요. 이때 쿠키(_ga 등)로 브라우저를 구분하는 값, 본 화면 주소, 들어온 경로, 기기·브라우저 종류, 대략의 지역(나라·도시)이 Google에 가요. 이름·이메일 같은 회원 정보는 보내지 않고, 통계로만 봐요. 브라우저 설정에서 쿠키를 막거나 Google 애널리틱스 차단 부가기능(tools.google.com/dlpage/gaoptout)을 쓰면 거부할 수 있고, 거부해도 서비스는 그대로 쓸 수 있어요.</p>
      </Section>
      <Section title="7. 개인정보 보호책임자">
        <p>{OPERATOR.owner}({OPERATOR.company} 대표) · <a href={`mailto:${OPERATOR.email}`} className="underline underline-offset-2 hover:text-mocha">{OPERATOR.email}</a></p>
      </Section>
      <Section title="8. 바뀌면">
        <p>처리방침을 바꾸면 적용 전에 알리고 다시 동의를 받아요. 공고일: 2026년 12월 28일 · 시행일: 2027년 1월 4일. 「팀 프로젝트 팀 페이지」 줄은 2027년 1월 3일에 알리고 2027년 1월 10일부터 적용해요.</p>
      </Section>
    </LegalDoc>
  );
}
