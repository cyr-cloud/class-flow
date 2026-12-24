import { NextRequest, NextResponse } from 'next/server';
import { dayChatAccess, readDayLogs, readRecent } from '@/lib/course/chatArchive';
import { chatCsv, chatFileName, chatTxt, mergeLogs } from '@/lib/course/chatLog';
import { createUserClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// CLS-106 수업 채팅 기록 읽기 · 내려받기.
//   ?recent=1       수업 중 지켜보기: 지금 붙은 수업의 최근 100개(운영진만)
//   ?format=csv|txt 차시 전체를 파일로
//   그 밖            차시 전체를 JSON으로
// 누가 읽어도 되는지는 DB 함수 day_chat_access(로그인한 본인 기준)가 정한다. 아니면 403.
export async function GET(request: NextRequest, { params }: { params: Promise<{ dayId: string }> }) {
  const { dayId } = await params;
  const headers = { 'Cache-Control': 'no-store' };
  let client;
  try { client = await createUserClient({ readOnly: true }); } catch { return NextResponse.json({ error: '로그인 설정을 확인할 수 없어요.' }, { status: 503, headers }); }
  const access = await dayChatAccess(client, dayId);
  if (!access) return NextResponse.json({ error: '이 차시의 채팅 기록을 볼 수 없어요.' }, { status: 403, headers });

  const q = request.nextUrl.searchParams;
  if (q.get('recent') === '1') {
    const live = access.codes.find((c) => c.live);
    if (!access.staff) return NextResponse.json({ error: '수업 중 채팅은 강사 · 운영자만 볼 수 있어요.' }, { status: 403, headers });
    if (!live) return NextResponse.json({ live: false, messages: [] }, { headers });
    const messages = await readRecent(live.code);
    if (!messages) return NextResponse.json({ error: '채팅 서버에 닿지 못했어요. 잠시 뒤 다시 읽어요.' }, { status: 502, headers });
    return NextResponse.json({ live: true, messages }, { headers });
  }

  const { logs, failed } = await readDayLogs(access);
  if (logs.length === 0 && failed > 0) return NextResponse.json({ error: '채팅 서버에 닿지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 502, headers });
  const lines = mergeLogs(logs);
  const format = q.get('format');
  if (format === 'csv' || format === 'txt') {
    const row = await client.from('class_days').select('day, title').eq('id', dayId).maybeSingle();
    const date = typeof row.data?.day === 'string' ? row.data.day : '';
    const title = typeof row.data?.title === 'string' && row.data.title ? row.data.title : date || '수업';
    const name = chatFileName(date, format);
    const body = format === 'csv' ? chatCsv(lines) : chatTxt(title, lines);
    return new NextResponse(body, { headers: { ...headers,
      'Content-Type': format === 'csv' ? 'text/csv; charset=utf-8' : 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="chat.${format}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    } });
  }
  return NextResponse.json({ messages: lines, cut: logs.some((l) => l.cut), failed }, { headers });
}
