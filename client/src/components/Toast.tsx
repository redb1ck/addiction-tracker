import { CheckCircle2, Info, X } from "lucide-react";

type Props = {
  message: string;
  tone?: "success" | "info";
  onClose: () => void;
};

function Toast({ message, tone = "success", onClose }: Props) {
  const Icon = tone === "success" ? CheckCircle2 : Info;

  return (
    <div className={`app-toast ${tone}`} role="status">
      <span className="toast-icon"><Icon size={18} /></span>
      <span>{message}</span>
      <button onClick={onClose} aria-label="Закрыть уведомление"><X size={15} /></button>
    </div>
  );
}

export default Toast;
