import ComplaintForm from "../components/complaint/ComplaintForm";
import RiskAssessment from "../components/complaint/RiskAssessment";
import Copilot from "../components/copilot/Copilot";

export default function Dashboard() {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Left – form + risk (page scroll) */}
      <div className="min-w-0 flex-1 space-y-6 lg:pr-2">
        <ComplaintForm />
        <RiskAssessment />
      </div>

      {/* Right – full-height sticky copilot */}
      <div className="w-full shrink-0 lg:sticky lg:top-24 lg:w-[380px] xl:w-[420px]">
        <div className="h-[calc(100vh-8rem)]">
          <Copilot />
        </div>
      </div>
    </div>
  );
}