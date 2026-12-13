"use server";

import { redirect } from "next/navigation";
import { checkAdmin } from "@/lib/auth/admin";
import { isSpirit } from "@/lib/space/spiritBlessing";
import { writeSpiritPreview } from "@/lib/space/spiritPreview";

export async function setSpiritPreview(form: FormData) {
  const me = await checkAdmin();
  if (me.access !== "admin" || !me.userId) throw Error("관리자만 가호를 테스트할 수 있어요.");
  const choice = form.get("choice");
  if (choice !== "owned" && !isSpirit(choice)) throw Error("테스트할 가호를 선택해 주세요.");
  await writeSpiritPreview(me.userId, choice === "owned" ? null : choice);
  redirect("/me?spirit-preview=saved#spirit-preview");
}
