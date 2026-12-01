import type { Metadata } from "next";
import AppNav from "@/components/finance/AppNav";
import { CategoryDetailProvider } from "@/components/finance/CategoryDetail";
import { FinanceProvider } from "@/components/finance/FinanceProvider";
import LanguageRoot from "@/components/finance/LanguageRoot";
import NeonLines from "@/components/finance/NeonLines";
import QuickAdd from "@/components/finance/QuickAdd";
import OnboardingGate from "@/components/finance/OnboardingGate";
import FeedbackButton from "@/components/finance/FeedbackButton";
import TrialRedirect from "@/components/finance/TrialRedirect";
import "./finance.css";

export const metadata: Metadata = {
  title: "Personal Finance · Your Finance Academy",
  applicationName: "Personal Finance",
  publisher: "Your Finance Academy (YFA)",
  description: "Your budgets, spending and net worth — in sync with the Personal Finance iOS app.",
  // Smart App Banner on iPhone/iPad once the app is in the App Store: set
  // NEXT_PUBLIC_PF_APP_STORE=on in Vercel (the homepage has its own switch,
  // PF_APP_STORE in public/home/index.html).
  ...(process.env.NEXT_PUBLIC_PF_APP_STORE === "on" ? { itunes: { appId: "6832963643" } } : {}),
};
import { EstimateHistory } from "@/components/finance/EarlierMonths";

export default function FinanceAppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="pf">
      <NeonLines lineCount={4} opacity={0.1} />
      <FinanceProvider>
        <LanguageRoot>
          <CategoryDetailProvider>
            <div className="pf-shell">
              <AppNav />
              <main className="pf-main">{children}</main>
              <QuickAdd />
              <OnboardingGate />
              <FeedbackButton />
              <TrialRedirect />
              <EstimateHistory />
            </div>
          </CategoryDetailProvider>
        </LanguageRoot>
      </FinanceProvider>
    </div>
  );
}
