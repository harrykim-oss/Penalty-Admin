// 디버그용: Sheets 인증/탭 lookup이 되는지 확인.
// curl http://localhost:3000/api/debug/sheets

import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getSheetsConfig } from "@/lib/sheets";

export async function GET() {
  const cfg = getSheetsConfig();
  if (!cfg) return NextResponse.json({ error: "no SHEETS_TUTOR_SHEET_ID" }, { status: 400 });

  const credsRaw = process.env.SHEETS_CREDENTIALS_JSON;
  if (!credsRaw)
    return NextResponse.json({ error: "no SHEETS_CREDENTIALS_JSON" }, { status: 400 });

  let creds;
  try {
    creds = JSON.parse(
      credsRaw.startsWith("{") ? credsRaw : Buffer.from(credsRaw, "base64").toString("utf8"),
    );
  } catch (e) {
    return NextResponse.json({ error: `creds parse: ${(e as Error).message}` }, { status: 500 });
  }

  try {
    const auth = new google.auth.GoogleAuth({
      credentials: creds,
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
    const sheets = google.sheets({ version: "v4", auth });
    const meta = await sheets.spreadsheets.get({ spreadsheetId: cfg.spreadsheetId });
    const tabs = (meta.data.sheets ?? []).map((s) => ({
      gid: s.properties?.sheetId,
      title: s.properties?.title,
      rows: s.properties?.gridProperties?.rowCount,
    }));
    const tutorTab = tabs.find((t) => t.gid === cfg.tutorGid);
    const penaltyTab = tabs.find((t) => t.gid === cfg.penaltyGid);
    return NextResponse.json({
      ok: true,
      spreadsheetTitle: meta.data.properties?.title,
      serviceAccount: creds.client_email,
      tutorTab,
      penaltyTab,
      allTabs: tabs,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, error: msg, hint: "서비스 계정 이메일을 시트에 공유했는지 확인" }, { status: 500 });
  }
}
