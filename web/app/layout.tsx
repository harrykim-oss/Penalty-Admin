import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "Qanda BizOps — 튜터 관리",
  description: "콴다과외 튜터 운영 콘솔",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>
        <div className="erp-shell">
          <Sidebar />
          {children}
        </div>
      </body>
    </html>
  );
}
