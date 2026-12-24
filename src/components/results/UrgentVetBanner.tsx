import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

const UrgentVetBanner = ({ reason }: { reason: string }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.97 }}
    animate={{ opacity: 1, scale: 1 }}
    role="alert"
    className="mt-5 mb-5 print-page rounded-2xl border-2 border-destructive bg-destructive/10 p-4"
  >
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 shrink-0 rounded-xl bg-destructive flex items-center justify-center">
        <AlertTriangle className="w-5 h-5 text-destructive-foreground" />
      </div>
      <div className="flex-1">
        <div className="text-[10px] font-black uppercase tracking-wider text-destructive-ink mb-1">
          Emergency
        </div>
        <p className="text-sm font-bold text-foreground mb-1">{reason}</p>
        <p className="text-xs text-foreground/80">
          Call the clinic on the way. Keep your dog cool and calm. Do not wait on an app, and do not give human medication.
        </p>
      </div>
    </div>
  </motion.div>
);

export default UrgentVetBanner;
