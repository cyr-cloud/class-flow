"use client";
import { ChatToggle, ChatRailCard, useChatInRail } from "./chat/ChatRoom";

// 강사용 진행 화면.
// 슬라이드를 넘기면 patch()로 상태가 전파되어 학생 화면이 따라온다.
// PDF와 함께 교안 마크다운을 올리면 실습·퀴즈 슬라이드를 알아보고, 그 자리에서
// 참여요소를 열고 응답 현황을 본다. 실습 슬라이드는 실습 게시판과 연결된다.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import SlideStage from "./lecture/SlideStage";
import WebDeckConnect from "./lecture/WebDeckConnect";
import { nextWebStep, webPage } from "@/lib/lecture/webDeck";
import WebStepDots, { webStepInfo } from "@/components/lecture/WebStepDots";
import SlideActivities from "./lecture/SlideActivities";
import SlideComposer from "./lecture/SlideComposer";
import PresentView from "./lecture/PresentView";
import LiveTimer from "./lecture/LiveTimer";
import LiveRanking from "./lecture/LiveRanking";
import GuideTocCard from "./lecture/GuideTocCard";
import { useDragMove } from "@/lib/ui/useDragMove";
import { isSharedKey } from "@/lib/sync/pdfStore";
import { upload } from "@vercel/blob/client";
import { useSync } from "@/lib/sync/useSync";
import LessonTitle from "./lecture/LessonTitle";
import { deckFromTitles } from "@/lib/lecture/parseDeck";
import { extractTitles } from "@/lib/lecture/pdfTitles";
import { useCurrentSlide, useDeckState, useLabSlides } from "@/lib/lecture/useDeck";
import { QuizItem } from "@/lib/types";
import { liveClient } from "@/lib/live/client";
import { accountStatus } from "@/lib/auth/statusStore";
import LiveStatus from "./lecture/LiveStatus";
import OnboardingModal from "./lecture/OnboardingModal";
import type { GenerationMode } from "@/lib/lecture/aiQuizRules";
import InsertSlide from "./lecture/InsertSlide";
import SpeakerNotes from "./lecture/SpeakerNotes";
import LessonBackups from "./lecture/LessonBackups";
import StudentJoinQr from "./lecture/StudentJoinQr";
import TeacherLink from "./lecture/TeacherLink";
import ToolDialog from "./lecture/ToolDialog";
import LecturePdfLink from "./lecture/LecturePdfLink";
import VillageStrip from "./lecture/VillageStrip";
import StudentReport from "./lecture/StudentReport";
import { PDF_UPLOAD_MAX_BYTES, PDF_UPLOAD_SIZE_ERROR } from "@/lib/lecture/uploadLimits";

const noSubscribe = () => () => {};
const emptyString = () => "";

export default function TeacherView({ sessionId, localUploads = false, cloudConversion = false }: { sessionId: string; localUploads?: boolean; cloudConversion?: boolean }) {
  // 오른쪽 열(참여 랭킹·목차)은 통째로 끌어 옮긴다. 위치는 이 브라우저에 기억
  const { ref: railRef, style: railStyle, handle: railHandle } = useDragMove<HTMLDivElement>("cf-drag-teacher-rail");
  const chatInRail = useChatInRail();
  const { state, patch } = useSync(sessionId);
  const { deck, responses, posts } = useDeckState(sessionId);
  const slide = useCurrentSlide(sessionId, state.currentSlide);
  const labSlides = useLabSlides(sessionId);

  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  // CLS-77: 테스트로 쌓인 학생 기록을 지운다(강사만). 되돌릴 수 없어서 두 번 묻는다
  async function clearStudents() {
    if (!confirm("이 수업의 학생 기록을 모두 지울까요?\n\n지워지는 것: 퀴즈·설문·단어 응답, 실습 결과물, 이모지 반응, 학생 이름 목록, 참여 랭킹, AI 학생 분석\n남는 것: 교안·슬라이드·판서·수업 설정\n(채팅은 지워지지 않아요)")) return;
    if (prompt("되돌릴 수 없어요. 정말 지우려면 「지우기」라고 입력해 주세요.")?.trim() !== "지우기") { setNotice("학생 기록을 지우지 않았어요."); return; }
    setBusy("clear");
    try {
      await liveClient(sessionId).send({ action: "clearStudents" });
      setNotice("학생 기록을 모두 지웠어요.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "학생 기록을 지우지 못했어요."); }
    finally { setBusy(""); }
  }
  // 샘플 강의는 노트를 서버에 넣어두어서, PPT를 올리지 않아도 AI로 뽑아볼 수 있다
  const isSample = state.pdfKey?.startsWith("/samples/") ?? false;
  const isLocalPpt = localUploads && !!state.pdfKey?.startsWith("/api/local-material/") && /\.pptx$/i.test(state.pdfName ?? "");
  const isCloudPpt = cloudConversion && !localUploads && /\.pptx$/i.test(state.pdfName ?? "");
  const supportsPpt = localUploads || cloudConversion;
  const pendingConversion = useSyncExternalStore(noSubscribe, useCallback(() => localStorage.getItem(`classflow:conversion:${sessionId}`) ?? "", [sessionId]), emptyString);

  /**
   * 올린 슬라이드가 학생 기기까지 갔는지.
   * 공유 저장소에 올라갔으면 주소(https://…)가 키가 되고, 실패해서 이 브라우저에만
   * 남았으면 «세션:uuid» 꼴이 된다. 후자면 학생 화면이 비므로 강사에게 알려줘야 한다.
   */
  const slidesShared = !state.pdfKey || isSharedKey(state.pdfKey);
  /** PDF 없이 움직이는 교안만으로 연 수업 — 자료 키가 /lectures/ 주소다 */
  const webOnly = !!state.pdfKey?.startsWith("/lectures/");
  const [pen, setPen] = useState(false);
  const moreRef = useRef<HTMLDetailsElement>(null);
  const [presenting, setPresenting] = useState(false);
  const [insertAt, setInsertAt] = useState<{ page: number; side: "before" | "after" } | null>(null);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  useEffect(() => () => { if (exportUrl) URL.revokeObjectURL(exportUrl); }, [exportUrl]);
  const account = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  // 아래에 접혀 있던 도구는 머리글 단추로 여는 창으로 옮겼다 (CLS-56)
  const [tool, setTool] = useState<"compose" | "invite" | "teacherLink" | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

  // location은 React 밖의 값이라 외부 스토어로 읽는다 (effect 안 setState 회피)
  const studentUrl = useSyncExternalStore(
    noSubscribe,
    useCallback(() => `${window.location.origin}/student/${sessionId}`, [sessionId]),
    emptyString,
  );

  const copyStudentLink = async () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(studentUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
    copyTimer.current = setTimeout(() => setCopyStatus("idle"), 2500);
  };

  /**
   * 올린 슬라이드를 공유 저장소에 두고 그 주소를 슬라이드 키로 쓴다.
   * 저장소가 없는 환경(로컬)에서는 예전처럼 이 브라우저에만 넣는다 — 그때는
   * 학생 화면에 안 보이므로, 아래 canShareSlides로 강사에게 알려준다.
   */
  const storeAndUse = useCallback(
      async (buf: ArrayBuffer, name: string, notes: { slideNo: number; text: string }[] = [], original?: File) => {
      if (!buf.byteLength || buf.byteLength > PDF_UPLOAD_MAX_BYTES) throw new Error(PDF_UPLOAD_SIZE_ERROR);
      if (!new TextDecoder().decode(buf.slice(0, 5)).startsWith("%PDF-")) throw new Error("올바른 PDF 파일을 선택해 주세요.");
      await liveClient(sessionId).send({ action: "patch", partial: {} });
      const token = localStorage.getItem(`classflow:teacher:${sessionId}`) ?? "";
      let key: string;
      if (localUploads) {
        const form = new FormData();
        form.append("pdf", new Blob([buf], { type: "application/pdf" }), "lesson.pdf");
          form.append("notes", JSON.stringify(notes));
          if (original) form.append("original", original);
        const response = await fetch(`/api/local-material?sessionId=${encodeURIComponent(sessionId)}`, { method: "POST", headers: { "x-teacher-token": token }, body: form });
        const body = await response.json();
        if (!response.ok || !body.url) throw new Error(body.error ?? "로컬에 저장하지 못했어요.");
        key = body.url;
      } else {
      const blob = await upload(`decks/${sessionId}/${crypto.randomUUID()}.pdf`, new Blob([buf], { type: "application/pdf" }), {
        access: "public", handleUploadUrl: "/api/slides", clientPayload: JSON.stringify({ sessionId }),
        headers: { "x-teacher-token": token }, multipart: true,
        onUploadProgress: ({ percentage }) => setNotice(`PDF 공유 저장소에 올리는 중… ${Math.round(percentage)}%`),
      });
      key = blob.url;
      }
      const titles = await extractTitles(key);
      // 다른 자료의 퀴즈와 가이드가 새 PDF에 잘못 연결되지 않게 새 덱으로 교체한다.
      await liveClient(sessionId).send({ action: "replaceMaterial", pdfKey: key, name, deck: { sessionId, classId: null,
        slides: deckFromTitles(titles.map((title, i) => title || `슬라이드 ${i + 1}`)), source: "pdf", updatedAt: Date.now() } });
      setNotice(localUploads ? `${titles.length}쪽을 이 컴퓨터에 저장했어요. 같은 로컬 서버의 학생 화면에서도 볼 수 있어요. 발표자 노트 ${notes.length}쪽 · AI는 실행하지 않았어요.` : "PDF를 공유했어요. 학생도 같은 슬라이드를 볼 수 있습니다.");
      return key;
    },
    [sessionId, localUploads],
  );

  const applyConvertedPdf = useCallback(async (key: string, name: string) => {
    setNotice("변환한 PDF의 페이지를 읽고 수업을 준비하고 있어요…");
    const titles = await extractTitles(key);
    await liveClient(sessionId).send({ action: "replaceMaterial", pdfKey: key, name, deck: { sessionId, classId: null,
      slides: deckFromTitles(titles.map((title, i) => title || `슬라이드 ${i + 1}`)), source: "pdf", updatedAt: Date.now() } });
    localStorage.removeItem(`classflow:conversion:${sessionId}`);
    setNotice(`${titles.length}쪽 PPT를 불러왔어요. 기존 퀴즈 페이지를 확인합니다.`);
  }, [sessionId]);

  const importExistingQuizzes = useCallback(async (file?: File) => {
    setBusy("import");
    try {
      const {extractNotes}=await import("@/lib/lecture/pptxNotes");
      let notes;
      if(file) notes=extractNotes(await file.arrayBuffer());
      else if(cloudConversion && !localUploads) {
        const {originalSharedPpt}=await import("@/lib/conversion/client");
        notes=extractNotes(await originalSharedPpt(sessionId));
      } else {
        const response=await fetch(`/api/local-material?sessionId=${encodeURIComponent(sessionId)}`,{headers:{"x-teacher-token":localStorage.getItem(`classflow:teacher:${sessionId}`)??""}});
        const body=await response.json();
        if(!response.ok) throw Error(body.error??"발표자 노트를 읽지 못했어요.");
        notes=body.notes;
      }
      const {importPptQuizzes}=await import("@/lib/lecture/importPptQuizzes");
      setNotice(await importPptQuizzes(sessionId,notes,setNotice));
    } catch(error) {setNotice(error instanceof Error?error.message:"PPT 퀴즈를 불러오지 못했어요. 다시 불러오기를 눌러 주세요.");}
    finally {setBusy("");}
  },[sessionId,cloudConversion,localUploads]);

  /** 대용량 PPT는 암호화 후 Blob으로 직접 업로드한다. */
  const onSlideFile = useCallback(async (file: File) => {
    setBusy("pdf");
    setNotice("");
    try {
      if (cloudConversion && !localUploads && /\.pptx$/i.test(file.name)) {
        await liveClient(sessionId).send({ action: "patch", partial: {} });
        const { convertSharedPpt } = await import("@/lib/conversion/client");
        const result = await convertSharedPpt(sessionId, file, setNotice);
        await applyConvertedPdf(result.url, result.name);
        await importExistingQuizzes(file);
      } else if (localUploads && /\.pptx$/i.test(file.name)) {
        if (file.size > 200 * 1024 * 1024) throw new Error("200MB 이하 PPTX를 선택해 주세요.");
        setNotice("PPT의 발표자 노트를 읽고 있어요. AI를 호출하지 않습니다.");
        const { extractNotes } = await import("@/lib/lecture/pptxNotes");
        const notes = extractNotes(await file.arrayBuffer());
        await liveClient(sessionId).send({ action: "patch", partial: {} });
        const token = localStorage.getItem(`classflow:teacher:${sessionId}`) ?? "";
        const form = new FormData(); form.append("file", file);
        setNotice("PPT를 PDF로 변환 중이에요. 자료 크기에 따라 최대 3분 정도 걸릴 수 있어요.");
        const response = await fetch(`/api/convert?sessionId=${encodeURIComponent(sessionId)}`, { method: "POST", headers: { "x-teacher-token": token }, body: form, signal: AbortSignal.timeout(200000) });
        if (!response.ok) { const body = await response.json(); throw new Error(body.error ?? "PPT 변환에 실패했어요."); }
        setNotice("변환한 PDF를 저장하고 페이지를 읽는 중이에요…");
        await storeAndUse(await response.arrayBuffer(), file.name, notes, file);
        await importExistingQuizzes(file);
      } else {
        if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") throw new Error(localUploads ? "PPTX 또는 PDF 파일을 선택해 주세요." : "PDF 파일만 업로드할 수 있습니다.");
        if (!file.size || file.size > PDF_UPLOAD_MAX_BYTES) throw new Error(PDF_UPLOAD_SIZE_ERROR);
        await storeAndUse(await file.arrayBuffer(), file.name);
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "PDF를 업로드하지 못했어요.");
    } finally { setBusy(""); }
  }, [storeAndUse, localUploads, cloudConversion, sessionId, applyConvertedPdf, importExistingQuizzes]);

  /**
   * 슬라이드 한 장의 발표자 노트(강의 대본)를 읽어 문항을 만든다.
   * 제목만으로는 «여기 퀴즈가 있다»까지만 알 수 있고, 문항·선택지·정답은 대본에 있다.
   */
  const askFor = useCallback(
    async (slideNo: number, titles: string[], mode: GenerationMode) => {
      const form = new FormData();
      if (isSample) form.append("sample", "true");
      else if (isCloudPpt) {
        const { originalSharedPpt } = await import("@/lib/conversion/client");
        const { extractNotes } = await import("@/lib/lecture/pptxNotes");
        const notes = extractNotes(await originalSharedPpt(sessionId)).filter(n => n.slideNo === slideNo && n.text.trim());
        if (!notes.length) throw new Error("이 슬라이드에는 발표자 노트가 없어요. 노트가 있는 페이지를 선택해 주세요.");
        form.append("notes", JSON.stringify(notes));
      } else {
        const token = localStorage.getItem(`classflow:teacher:${sessionId}`) ?? "";
        const response = await fetch(`/api/local-material?sessionId=${encodeURIComponent(sessionId)}`, { headers: { "x-teacher-token": token } });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "발표자 노트를 읽지 못했어요.");
        const notes = (body.notes as { slideNo: number; text: string }[]).filter(n => n.slideNo === slideNo && n.text.trim());
        if (!notes.length) throw new Error("이 슬라이드에는 발표자 노트가 없어요. 노트가 있는 페이지를 선택해 주세요.");
        form.append("notes", JSON.stringify(notes));
      }
      form.append("mode", mode);
      form.append("slideNos", JSON.stringify([slideNo]));
      form.append("titles", JSON.stringify(titles));
      // Only quiz text/answers are context; never send student responses or submissions.
      const history = [...(deck?.slides ?? [])].sort((a, b) => a.slideNo - b.slideNo)
        .flatMap(s => s.items.map(item => ({
          slideNo: s.slideNo, question: item.question, options: item.options,
          answers: item.answers, ...(item.quizType ? { quizType: item.quizType } : {}),
        })));
      const before = history.filter(item => item.slideNo <= slideNo).slice(-80);
      const after = history.filter(item => item.slideNo > slideNo).slice(0, 20);
      form.append("quizHistory", JSON.stringify([...before, ...after]));

      const res = await fetch(`/api/extract-quiz?sessionId=${encodeURIComponent(sessionId)}`, {
        method: "POST", headers: { "x-teacher-token": localStorage.getItem(`classflow:teacher:${sessionId}`) ?? "" }, body: form,
      });
      const body = (await res.json()) as { items?: QuizItem[]; error?: string };
      if (!res.ok || !body.items) throw new Error(body.error ?? "문항을 뽑지 못했어요.");
      return body.items;
    },
    [deck, isSample, isCloudPpt, sessionId],
  );

  /** 만든 문항을 그 슬라이드에만 얹는다 */
  const attach = useCallback(
    async (made: Map<number, QuizItem[]>) => {
      const current = liveClient(sessionId).snapshot().deck;
      if (!current) throw new Error("수업 자료를 찾지 못했어요.");
      await liveClient(sessionId).send({ action: "deck", deck: { ...current,
        slides: current.slides.map((s) => {
          const items = made.get(s.slideNo);
          if (!items?.length) return s;
          return {
            ...s,
            kind: s.kind === "normal" ? "quiz" : s.kind,
            items: [
              ...s.items,
              ...items.map((item, i) => ({
                ...item,
                id: `ai${s.slideNo}_${Date.now().toString(36)}_${i}`,
                slideNo: s.slideNo,
                no: s.items.length + i + 1,
              })),
            ],
          };
        }), updatedAt: Date.now(),
      } });
    },
    [sessionId],
  );

  /** 지금 보고 있는 슬라이드에서 «대본으로 만들기»를 눌렀을 때 */
  const extractWithAi = useCallback(async (mode: GenerationMode = "quiz") => {
    if ((!isSample && !isLocalPpt && !isCloudPpt) || slide?.content) {
      setNotice("해당 기능은 발표자 노트가 포함된 PPT에서만 사용 가능합니다.");
      return "해당 기능은 발표자 노트가 포함된 PPT에서만 사용 가능합니다.";
    }
    const slideNo = state.currentSlide;

    setBusy("ai");
    setNotice(`${slideNo}쪽 강의 대본을 읽는 중이에요…`);
    try {
      const titles = state.pdfKey ? await extractTitles(state.pdfKey) : [];
      const items = await askFor(slide?.pdfPage ?? slideNo, titles, mode);
      if (items.length === 0) {
        setNotice(`${slideNo}쪽 대본에는 물어볼 만한 내용이 없어요. «＋ 퀴즈 문항»으로 직접 넣으셔도 됩니다.`);
        return `${slideNo}쪽 대본에는 물어볼 만한 내용이 없어요. «＋ 퀴즈 문항»으로 직접 넣으셔도 됩니다.`;
      }
      await attach(new Map([[slideNo, items]]));
      // 화면은 그대로 둔다 — 문항이 이 슬라이드 바로 아래에 생긴다
      setNotice(`${slideNo}쪽 대본에서 ${items.length}문항을 만들었어요. 아래에서 확인하고, 고칠 곳은 «문항 수정»으로 바꿔 주세요.`);
      return `${slideNo}쪽 대본에서 ${items.length}문항을 만들고 저장했어요. 아래에서 확인해 주세요.`;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "문항을 뽑지 못했어요.");
      return error instanceof Error ? error.message : "문항을 뽑지 못했어요.";
    } finally {
      setBusy("");
    }
  }, [askFor, attach, isSample, isLocalPpt, isCloudPpt, state.currentSlide, state.pdfKey, slide]);

  // public/samples 에 넣어둔 강의자료. 바꾸려면 이 경로만 고치면 된다.
  const loadSample = useCallback(async () => {
    setBusy("pdf");
    try {
      await liveClient(sessionId).send({ action: "sample" });
      const live = liveClient(sessionId).snapshot();
      const slides = live.deck?.slides ?? [];
      const labs = slides.filter((s) => s.kind === "lab").length;
      const items = slides.reduce((n, s) => n + s.items.length, 0);
      setNotice(`${live.session.pdfName ?? "샘플"} · ${slides.length}장 · 실습 ${labs}개 · 참여요소 ${items}문항을 준비했어요. 학생 입장 링크로 바로 참여할 수 있어요.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "샘플을 불러오지 못했어요.");
    } finally {
      setBusy("");
    }
  }, [sessionId]);

  /**
   * 지금 보고 있는 슬라이드를 실습으로 만든다.
   * 결과물 게시판은 수업 안에 같이 들어 있어서, 실습으로 표시하면 바로 쓸 수 있다.
   */
  const addBoardHere = useCallback(async () => {
    const slideNo = state.currentSlide;
    // 실습 번호는 이미 있는 것 다음으로. 교안에서 온 번호(실습 6~11)와 이어지게 한다.
    const labNo = slide?.labNo ?? Math.max(0, ...labSlides.map((s) => s.labNo ?? 0)) + 1;
    await liveClient(sessionId).send({ action: "markLab", slideNo, labNo });
    setNotice(`${slideNo}쪽을 실습 ${labNo}로 만들었어요. 학생 화면에 결과물 올리기가 붙습니다.`);
  }, [labSlides, sessionId, slide, state.currentSlide]);

  // 정답 공개 — 웹교안 퀴즈 장이면 교안의 정답·해설 단계도 함께 맞춘다 (CLS-45)
  const toggleReveal = useCallback(() => {
    const reveal = !state.revealAnswer;
    const page = webPage(state.webDeck, slide?.pdfPage ?? state.currentSlide, Boolean(slide?.content));
    if (page !== null && slide?.items.some((i) => i.id.startsWith("web-"))) patch({ revealAnswer: reveal, webStep: reveal ? state.webDeck?.steps[page - 1] ?? 0 : 0 });
    else patch({ revealAnswer: reveal });
  }, [state.revealAnswer, state.webDeck, state.currentSlide, slide, patch]);

  const go = useCallback(
    (delta: number) => {
      const total = state.totalSlides || 1;
      // 응답을 기다리는 이동이 있으면 그 장에서 이어 센다(빠르게 눌러도 누른 만큼 넘어가게)
      const from = liveClient(sessionId).targetSlide();
      // 움직이는 교안 장이면 「클릭하면 하나씩」을 먼저 넘긴다(CLS-44)
      // 빠르게 눌러 장 이동이 아직 가는 중이면, 도착할 장의 처음 단계(0)부터 센다
      const at = from === state.currentSlide ? slide : deck?.slides.find((s) => s.slideNo === from) ?? null;
      const page = webPage(state.webDeck, at?.pdfPage ?? from, Boolean(at?.content));
      const step = nextWebStep(state.webDeck, page, from === state.currentSlide ? state.webStep ?? 0 : 0, delta);
      if (step !== null) {
        // 웹교안 퀴즈 장(CLS-45): 마지막 단계(정답·해설)로 넘기면 정답 공개도 같이, 되돌리면 같이 숨긴다
        const webQuiz = from === state.currentSlide && page !== null && !!at?.items.some((i) => i.id.startsWith("web-") && i.answers.length > 0);
        if (webQuiz) patch({ webStep: step, revealAnswer: step >= (state.webDeck?.steps[page - 1] ?? 0) });
        else if (from === state.currentSlide) patch({ webStep: step });
        else patch({ currentSlide: from, webStep: step, revealAnswer: false });
        return;
      }
      const next = Math.min(Math.max(1, from + delta), total);
      if (next !== from) patch({ currentSlide: next, revealAnswer: false });
    },
    [sessionId, state.totalSlides, state.currentSlide, state.webDeck, state.webStep, slide, deck, patch],
  );

  // 처음·끝 한 번에(CLS-94, 2026-12-18 사용자 카드 「강사 화면 이동 줄에도 처음·끝 버튼을 넣을까요?」 → 「넣어줘」). 학생 화면도 같이 넘어간다
  const jumpEdge = useCallback(
    (to: "first" | "last") => {
      const n = to === "first" ? 1 : state.totalSlides || 1;
      if (n !== state.currentSlide) patch({ currentSlide: n, revealAnswer: false });
    },
    [state.totalSlides, state.currentSlide, patch],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (presenting || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('dialog[open], [role="dialog"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" || e.key === "PageDown") go(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, presenting]);

  const stopPresenting = useCallback(() => setPresenting(false), []);

  const hasAnswers = slide?.items.some(item => item.hasAnswer ?? item.answers.length > 0) ?? false;

  return (
    <div className="min-h-screen bg-cream">
      <LiveTimer sessionId={sessionId} role="teacher" />
      {/* 오른쪽 열 떠 있는 카드: 참여 랭킹 → 가이드 장 목차(CLS-74) — 학생 화면과 같은 짜임.
          2026-12-10 사용자 「목차가 왜 아직도 하얀색 안에 있어?」: 목차 카드를 학생 화면에만 붙여 강사 화면은 교안 안 목차가 그대로였다 */}
      <div ref={railRef} style={railStyle} className={`rail-fixed pointer-events-none fixed top-44 z-30 flex max-h-[calc(100svh-11rem-1rem)] ${chatInRail ? "h-[calc(100svh-11rem-1rem)]" : ""} flex-col items-end gap-1.5`}>
        <span {...railHandle} aria-hidden className="pointer-events-auto mr-2.5 flex h-3 w-14 select-none items-center justify-center self-end rounded-full bg-line-strong/70 hover:bg-mocha/60"><span className="h-0.5 w-6 rounded-full bg-paper" /></span>
        <div className={`flex min-h-0 w-full flex-col items-end gap-3 ${chatInRail ? "flex-1" : ""}`}>
          {/* CLS-82: 채팅은 이 열 안의 카드로 연다(본문 폭은 그대로). 여는 동안 랭킹·목차는 잠시 빠진다 */}
          <ChatRailCard />
          {!chatInRail && <><LiveRanking sessionId={sessionId} teacher docked />
          <GuideTocCard /></>}
        </div>
      </div>
      {/* 지금 어느 수업을 진행 중인지가 이 화면에서 제일 큰 글자여야 한다 */}
      <header className="sticky top-24 z-20 border-b border-line-strong bg-paper">
        <div className="page-x page-rail flex flex-wrap items-center gap-x-4 gap-y-3 py-5">
          <div className="min-w-0">
            <p className="flex items-center gap-2">
              <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
                강사 화면
              </span>
              <span className="tabular-nums text-xs text-mute">
                {state.totalSlides ? `${state.totalSlides}장` : "슬라이드 없음"}
              </span>
            </p>
            {state.pdfName ? (
              <LessonTitle title={state.title} fallback={state.pdfName} onSave={(title) => patch({ title })} />
            ) : (
              <h1 className="mt-2 truncate text-2xl font-bold leading-tight text-ink">슬라이드를 올려주세요</h1>
            )}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {/* 2026-12-05 사용자 「레이아웃 직관적이지 않은 것 고쳐」: 수업 중에는 연결 표시·백업·채팅만 밖에, 자료 올리기·샘플·내려받기는 «더보기» 안에 */}
            <LiveStatus sessionId={sessionId} compact />
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="rounded-full px-3 py-2 text-sm text-mute transition-colors hover:bg-gardenia hover:text-ink"
            >
              사용법
            </button>
            {account?.admin && state.pdfKey && (
              <button
                type="button"
                aria-pressed={!state.unlisted}
                title={state.unlisted ? "마을의 «지금 하는 강의»에 보이지 않아요. 누르면 공개로 바꿔요." : "이 화면을 열어 두면 마을의 «지금 하는 강의»에 보여요. 누르면 비공개로 바꿔요."}
                onClick={() => patch({ unlisted: !state.unlisted })}
                className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha"
              >
                {state.unlisted ? "🔒 비공개 강의" : "🌐 공개 강의"}
              </button>
            )}
            {/* 녹화 강의처럼 학생이 없는 수업에선 끈다 — 끄면 강사·학생 화면 모두에서 사라진다 */}
            <button
              type="button"
              aria-pressed={state.ranking !== false}
              title={state.ranking !== false ? "학생 화면과 이 화면 오른쪽에 참여 랭킹이 보여요. 녹화 강의라면 눌러서 끄세요." : "참여 랭킹이 꺼져 있어요. 실시간 수업이면 눌러서 켜세요."}
              onClick={() => patch({ ranking: state.ranking === false })}
              className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha"
            >
              {state.ranking !== false ? "🏆 랭킹 켜짐" : "🏆 랭킹 꺼짐"}
            </button>
            {state.pdfKey && <button type="button" onClick={() => setTool("compose")} title="이 슬라이드에 퀴즈·실습을 붙여요" className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha">＋ 퀴즈·실습</button>}
            {studentUrl && <button type="button" onClick={() => setTool("invite")} title="학생 입장 링크와 QR코드" className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha">📱 학생 초대</button>}
            <button type="button" onClick={() => setTool("teacherLink")} title="다른 기기에서 강사로 열기" className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha">🔑 강사용 링크</button>
            <LessonBackups sessionId={sessionId} ready={!!deck} />
            <ChatToggle />
            {(() => {
              const extra = <>
            <button
              onClick={loadSample}
              disabled={busy !== ""}
              title="준비된 강의자료 61장과 퀴즈·실습을 열어 체험합니다"
              className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha disabled:opacity-40"
            >
              샘플 수업 체험하기
            </button>
            {(isLocalPpt || isCloudPpt) && <button disabled={!!busy} onClick={async () => {
              setBusy("pptx");
              try {
                let original: Blob;
                if (isCloudPpt) {
                  const { originalSharedPpt } = await import("@/lib/conversion/client");
                  original = new Blob([await originalSharedPpt(sessionId)], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
                } else {
                  const token = localStorage.getItem(`classflow:teacher:${sessionId}`) ?? "";
                  const response = await fetch(`/api/local-material?sessionId=${encodeURIComponent(sessionId)}&download=pptx`, { headers: { "x-teacher-token": token } });
                  if (!response.ok) throw new Error((await response.json()).error ?? "PPTX를 내려받지 못했어요.");
                  original = await response.blob();
                }
                const url = URL.createObjectURL(original);
                const link = document.createElement("a"); link.href = url; link.download = state.pdfName ?? "수업자료.pptx"; link.click();
                setTimeout(() => URL.revokeObjectURL(url), 60000);
                setNotice("업로드한 원본 PPTX 다운로드를 시작했어요. 추가 페이지는 수업 PDF에 포함됩니다.");
              } catch (error) { setNotice(error instanceof Error ? error.message : "PPTX 다운로드 실패"); }
              finally { setBusy(""); }
            }} className="rounded-full border border-line-strong px-4 py-2 text-sm disabled:opacity-40">원본 PPTX 다운로드</button>}
            {webOnly && state.webDeck && <LecturePdfLink sessionId={sessionId} deckUrl={state.webDeck.url} title={state.title || state.pdfName || state.webDeck.title || "교안"} />}
            {state.pdfKey && !webOnly && <button disabled={!!busy} onClick={async () => {
              setBusy("export"); setNotice("추가 페이지를 포함한 PDF를 만드는 중이에요…");
              try {
                const { downloadLessonPdf } = await import("@/lib/lecture/exportLessonPdf");
                const exported = await downloadLessonPdf(liveClient(sessionId).snapshot());
                setExportUrl(exported.url);
                setNotice(`${exported.total}쪽 PDF 다운로드를 시작했어요. 추가 이미지와 현재 참여 결과가 포함됩니다.`);
              } catch (err) { setNotice(err instanceof Error ? err.message : "PDF를 만들지 못했어요."); }
              finally { setBusy(""); }
            }} title="추가 이미지와 현재 참여 결과를 포함합니다" className="rounded-full border border-line-strong px-4 py-2 text-sm disabled:opacity-40">{busy === "export" ? "PDF 만드는 중…" : "수업 PDF 다운로드"}</button>}
            <label
                title={supportsPpt ? "PPTX는 기존 퀴즈를 AI로 읽어 참여 문항으로 불러옵니다. 새 문제를 만들지는 않습니다." : "학생과 공유할 PDF 파일을 업로드하세요."}
                className="cursor-pointer rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-mocha-deep"
              >
                {busy === "pdf" ? "자료 준비 중…" : supportsPpt ? "PPTX·PDF 올려 수업 시작" : "PDF 업로드"}
                <span className="ml-2 text-xs opacity-75">PDF 최대 200MB</span>
                <input
                  type="file"
                  disabled={busy !== ""}
                  accept={supportsPpt ? ".pptx,.pdf,application/pdf" : ".pdf,application/pdf"}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onSlideFile(f);
                    e.target.value = "";
                  }}
                />
              </label>
              {(isLocalPpt || isCloudPpt) && <button disabled={!!busy} className="rounded-full border border-line-strong px-4 py-2 text-sm disabled:opacity-40" onClick={()=>void importExistingQuizzes()} title="이미 문항이 있는 페이지는 유지하고, 빈 퀴즈 페이지만 원본 PPT에서 읽습니다.">{busy==="import"?"PPT 퀴즈 불러오는 중…":"PPT 퀴즈 다시 불러오기"}</button>}
              {/* CLS-77 (2026-12-11 사용자 「테스트계정으로 들어간 학생들 기록이 남아있어서 그걸 지우고싶어」 → 「버튼 만들어」) */}
              <button disabled={!!busy} className="rounded-full border border-[#e0392b]/40 px-4 py-2 text-sm text-[#c0392b] hover:bg-[#fdecea] disabled:opacity-40" onClick={() => void clearStudents()}
                title="퀴즈·설문 응답, 결과물, 반응, 학생 이름, AI 학생 분석을 지워요. 교안·판서·설정은 남아요.">{busy === "clear" ? "지우는 중…" : "🧹 학생 기록 모두 지우기"}</button>
              </>;
              if (!state.pdfKey) return extra;
              return <details ref={moreRef} className="relative">
                <summary className="cursor-pointer list-none rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha [&::-webkit-details-marker]:hidden">더보기 ▾</summary>
                <div onClick={() => setTimeout(() => { if (moreRef.current) moreRef.current.open = false; }, 0)}
                  className="absolute right-0 z-30 mt-2 flex w-80 flex-col items-stretch gap-2 rounded-2xl border border-line bg-paper p-3 text-center shadow-xl">
                  {extra}
                </div>
              </details>;
            })()}
            {exportUrl && <a href={exportUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-mocha underline">최근 만든 PDF 열기</a>}
              {cloudConversion && pendingConversion && <button disabled={!!busy} className="rounded-full border border-line-strong px-4 py-2 text-sm disabled:opacity-40" onClick={async () => {
                setBusy("pdf");
                try {
                  const { waitForConversion } = await import("@/lib/conversion/client");
                  const result = await waitForConversion(sessionId, pendingConversion, setNotice);
                  await applyConvertedPdf(result.url, result.name);
                  await importExistingQuizzes();
                } catch (error) { setNotice(error instanceof Error ? error.message : "변환 결과를 확인하지 못했어요."); }
                finally { setBusy(""); }
              }}>변환 결과 확인</button>}

          </div>
        </div>
      </header>
      <VillageStrip teacher />

        {/* 강의 구성 요약 */}
        {deck && (
          <section aria-label="강의 구성" className="w-full border-b border-line bg-paper">
            <div className="page-x page-rail flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <p className="eyebrow">강의 구성</p>
              <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                <span className="rounded-full bg-mocha-tint px-3 py-1 text-mocha-deep">슬라이드 {deck.slides.length}장</span>{" "}<span className="rounded-full bg-tendril-tint px-3 py-1 text-tendril-deep">실습 {labSlides.length}개</span>{" "}<span className="rounded-full bg-viola-tint px-3 py-1 text-viola-deep">참여요소{" "}
                {deck.slides.reduce((n, s) => n + s.items.length + (s.content?.type === "wordcloud" || s.content?.type === "survey" ? 1 : 0), 0)}문항</span>
                {deck.source === "pdf" && " (PDF 제목으로 감지)"}
              </p>
              <span className="sm:ml-auto"><StudentReport sessionId={sessionId} /></span>
              {posts.length > 0 && (
                <p className="rounded-full bg-rosetan-tint px-3 py-1 text-sm text-rosetan-deep">
                  올라온 결과물 <span className="tabular-nums text-ink-soft">{posts.length}</span>개
                </p>
              )}
            </div>

          </section>
        )}

      {/* 넓이: 공통 여백 + 떠 있는 카드 자리, 슬라이드(양옆 넘김 단추 포함)는 화면 높이에 맞춘 폭·가이드 장은 본문 폭 전체 (LAY-01) */}
      <main className="page-x page-rail py-6">
        {!slidesShared && (
          <p className="mb-4 rounded-xl border border-rosetan/40 bg-rosetan/10 px-4 py-3 text-sm text-ink-soft">
            이 슬라이드는 <strong className="text-ink">이 브라우저에만</strong> 저장됐어요. 학생
            화면에는 보이지 않습니다. 슬라이드를 다시 올려보시고, 계속 이러면 저장 공간 설정을
            확인해 주세요.
          </p>
        )}
        {notice && (
          <p className="mb-4 rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink-soft">
            {notice}
          </p>
        )}

        {/* 지금 슬라이드 한 줄 — 왼쪽은 몇 쪽·쪽 고르기, 오른쪽은 이 슬라이드에 쓰는 도구.
            넘기기는 쪽 고르기 칸 앞뒤 ‹ › (2026-12-10 사용자 「가운데 ppt제목 칸을 줄이고 앞뒤에 이전 다음 버튼을 넣으면 좋겠어」) */}
        {state.pdfKey && <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-sm font-semibold tabular-nums text-white" aria-label="지금 슬라이드">
            {state.totalSlides ? `${state.currentSlide} / ${state.totalSlides}` : "–"}
          </span>
          {(() => {
            const info = webStepInfo(state.webDeck, slide?.pdfPage ?? state.currentSlide, Boolean(slide?.content), state.webStep ?? 0);
            return info && <WebStepDots max={info.max} now={info.now} />;
          })()}
          <button type="button" onClick={() => jumpEdge("first")} disabled={state.currentSlide <= 1} title="첫 장으로 — 학생 화면도 같이 넘어가요"
              className="shrink-0 rounded-full border border-line-strong bg-paper px-3 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha disabled:opacity-30">처음</button>
          <button type="button" onClick={() => go(-1)} disabled={state.currentSlide <= 1} aria-label="이전 슬라이드" title="이전 슬라이드 (←)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-line-strong bg-paper text-3xl leading-none text-ink-soft transition-colors hover:border-mocha hover:bg-gardenia hover:text-mocha disabled:opacity-30"><span aria-hidden className="-mt-1">‹</span></button>
          {deck ? (
            <select
              aria-label="슬라이드 고르기"
              title="눌러서 다른 슬라이드로 바로 가기"
              value={state.currentSlide}
              onChange={(e) => patch({ currentSlide: Number(e.target.value), revealAnswer: false })}
              className="min-w-0 max-w-2xl flex-1 basis-48 cursor-pointer rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-mocha"
            >
              {deck.slides.map((s) => {
                // 표시는 제목 앞에 둔다 — 제목 길이가 제각각이라 뒤에 붙이면 눈으로 못 훑는다
                // 실습 진행 체크(progress)는 가이드 안 ⭕/❌ 버튼이라 퀴즈로 세지 않는다
                // (CLS-98 · 2026-12-22 사용자 「실습가이드는 퀴즈 다 빼지않았나? 아직 제목엔 퀴즈1문항이 있네」)
                const quizCount = s.items.filter((i) => !i.progress).length;
                const marks = [
                  s.kind === "lab" ? `실습 ${s.labNo}` : null,
                  quizCount > 0 ? `퀴즈 ${quizCount}문항` : null,
                ].filter(Boolean);
                return (
                  <option key={s.slideNo} value={s.slideNo}>
                    {s.slideNo}. {marks.length > 0 && `[${marks.join(" · ")}] `}
                    {s.title}
                  </option>
                );
              })}
            </select>
          ) : (
            <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">{slide?.title}</span>
          )}
          <button type="button" onClick={() => go(1)} disabled={!!state.totalSlides && state.currentSlide >= state.totalSlides} aria-label="다음 슬라이드" title="다음 슬라이드 (→)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-line-strong bg-paper text-3xl leading-none text-ink-soft transition-colors hover:border-mocha hover:bg-gardenia hover:text-mocha disabled:opacity-30"><span aria-hidden className="-mt-1">›</span></button>
          <button type="button" onClick={() => jumpEdge("last")} disabled={!!state.totalSlides && state.currentSlide >= state.totalSlides} title="마지막 장으로 — 학생 화면도 같이 넘어가요"
              className="shrink-0 rounded-full border border-line-strong bg-paper px-3 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha disabled:opacity-30">끝</button>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-pressed={pen}
              disabled={!!slide?.content}
              onClick={() => setPen((v) => !v)}
              title={slide?.content ? "참여 질문·이미지 페이지에는 판서할 수 없어요" : "슬라이드 위에 펜으로 쓰기"}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:opacity-30 ${
                pen && !slide?.content ? "bg-mocha text-white" : "border border-line-strong text-ink-soft hover:border-mocha hover:text-mocha"
              }`}
            >
              ✎ {pen && !slide?.content ? "판서 중" : "판서"}
            </button>
            <button
              type="button"
              disabled={!hasAnswers}
              onClick={toggleReveal}
              title={hasAnswers ? "학생 화면에도 정답을 보여 줘요" : "정답이 있는 퀴즈 슬라이드에서 쓸 수 있어요"}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:opacity-30 ${
                state.revealAnswer && hasAnswers
                  ? "bg-tendril text-white"
                  : hasAnswers
                    ? "border-2 border-tendril text-tendril-deep hover:bg-tendril-tint"
                    : "border border-line-strong text-ink-soft"
              }`}
            >
              {state.revealAnswer && hasAnswers ? "정답 숨기기" : "정답 공개"}
            </button>
            <button
              type="button"
              onClick={() => setPresenting(true)}
              className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-mocha-deep"
            >
              전체화면 발표
            </button>
          </div>
        </div>}

        {/* 슬라이드 — 화면 너비 가득(2026-12-10 사용자 「기존에 ppt 앞뒤에 있던 버튼은 빼고 학생 화면이랑 동일하게 보이도록 전체화면으로」). 넘기기는 위 줄 ‹ › */}
        <div>
        <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-line bg-paper p-3">
          <SlideStage
            sessionId={sessionId}
            pdfKey={state.pdfKey}
            page={state.currentSlide}
            canDraw
            pen={pen}
            onPenChange={setPen}
            keyboardActive={!presenting}
            webDeck={state.webDeck}
            webStep={state.webStep ?? 0}
            reveal={state.revealAnswer}
            onWebKey={go}
            onLoaded={(total) => {
              const count = deck?.slides.length || total;
              if (count !== state.totalSlides) patch({ totalSlides: count });
            }}
          />
        </div>
        </div>
        {state.pdfKey && <div className="relative mt-2 flex flex-wrap items-center justify-between gap-2">
          <InsertSlide key={`before-${state.currentSlide}`} sessionId={sessionId} page={state.currentSlide} side="before" disabled={!!busy}
          open={insertAt?.page === state.currentSlide && insertAt.side === "before"} onToggle={() => setInsertAt(insertAt?.page === state.currentSlide && insertAt.side === "before" ? null : { page: state.currentSlide, side: "before" })} onClose={() => setInsertAt(null)} />
          <span className="hidden text-xs text-mute sm:block">참여 질문·이미지 페이지를 끼워 넣어요</span>
          <InsertSlide key={`after-${state.currentSlide}`} sessionId={sessionId} page={state.currentSlide} side="after" disabled={!!busy}
          open={insertAt?.page === state.currentSlide && insertAt.side === "after"} onToggle={() => setInsertAt(insertAt?.page === state.currentSlide && insertAt.side === "after" ? null : { page: state.currentSlide, side: "after" })} onClose={() => setInsertAt(null)} />
        </div>}

        {/* 실습 바(결과물 올리기)·퀴즈 카드는 슬라이드 바로 밑에 — 가이드 장이면 문서 끝 바로 아래 (2026-12-07 사용자 「결과물 올리기도 가이드 밑에다」) */}
        <SlideActivities
          sessionId={sessionId}
          slide={slide}
          posts={posts}
          responses={responses}
          role="teacher"
          reveal={state.revealAnswer}
        />

        {state.pdfKey && (!webOnly || !!state.webDeck) && <SpeakerNotes key={`${sessionId}:${state.pdfKey}:${state.webDeck?.url ?? ""}:${state.webDeck?.steps.length ?? 0}`} sessionId={sessionId}
          webDeckUrl={state.webDeck?.url ?? null}
          page={slide?.pdfPage ?? state.currentSlide} added={!!slide?.content} slideNo={state.currentSlide} total={state.totalSlides || 1} onStep={go}
          source={isSample ? "sample" : isCloudPpt ? "cloud" : isLocalPpt ? "local" : "pdf"} />}


        <WebDeckConnect sessionId={sessionId} webDeck={state.webDeck} />

        <ToolDialog open={tool === "compose"} title={`퀴즈·실습 추가 · ${state.currentSlide}번 슬라이드`} wide onClose={() => setTool(null)}>
        <SlideComposer
          sessionId={sessionId}
          slideNo={state.currentSlide}
          slide={slide}
          hasSlides={Boolean(state.pdfKey)}
          onAddBoard={addBoardHere}
          // 대본이 없는 자료여도 버튼은 보여준다 — 눌렀을 때 왜 안 되는지 알려주는 편이
          // 버튼이 없어서 «AI 기능이 어디 갔지» 하고 헤매는 것보다 낫다
          onGenerate={extractWithAi}
          generating={busy === "ai"}
          generationBlockedMessage={(!isSample && !isLocalPpt && !isCloudPpt) || slide?.content ? "해당 기능은 발표자 노트가 포함된 PPT에서만 사용 가능합니다." : undefined}
        />
        </ToolDialog>


        {/* 학생 링크 */}
        {studentUrl && (
          <ToolDialog open={tool === "invite"} title="학생 초대 · 링크와 QR코드" wide onClose={() => setTool(null)}>
            <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="w-full min-w-0 flex-1">
            <p className="eyebrow">학생 입장 링크</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-paper px-3 py-2 font-mono text-sm text-ink-soft">
                {studentUrl}
              </code>
              <button
                onClick={() => void copyStudentLink()}
                aria-live="polite"
                className="shrink-0 rounded-full border border-line-strong bg-paper px-4 py-2 text-sm text-ink-soft hover:border-mocha hover:text-mocha"
              >
                {copyStatus === "copied" ? "복사됐어요!" : copyStatus === "error" ? "복사 실패 · 재시도" : "복사"}
              </button>
            </div>
            <p className="mt-2 text-xs text-mute">
              링크를 보내거나 QR코드를 보여 주세요. 학생은 가입 없이 수업에 참여할 수 있어요.
            </p>
            </div>
            <StudentJoinQr url={studentUrl} sessionId={sessionId} />
            </div>
          </ToolDialog>
        )}
        <TeacherLink sessionId={sessionId} open={tool === "teacherLink"} onClose={() => setTool(null)} />
      </main>

      {presenting && (
        <PresentView
          sessionId={sessionId}
          pdfKey={state.pdfKey}
          page={state.currentSlide}
          total={state.totalSlides}
          slide={slide}
          posts={posts}
          responses={responses}
          role="teacher"
          reveal={state.revealAnswer}
          onPrev={() => go(-1)}
          onNext={() => go(1)}
          onFirst={() => jumpEdge("first")}
          onLast={() => jumpEdge("last")}
          webDeck={state.webDeck}
          webStep={state.webStep ?? 0}
          onToggleReveal={toggleReveal}
          onClose={stopPresenting}
        />
      )}

      <OnboardingModal
        role="teacher"
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
        onStartSample={loadSample}
        loading={busy !== ""}
      />
    </div>
  );
}

