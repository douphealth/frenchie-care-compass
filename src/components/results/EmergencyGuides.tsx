import { QuizAnswers } from '@/lib/quizData';
import { buildEmergencyGuides } from '@/lib/emergencyGuides';

/** Shown to everyone when EMERGENCY_GUIDES_FREE is true. See offerConfig.ts. */
const EmergencyGuides = ({ answers }: { answers: QuizAnswers }) => (
  <div data-testid="free-emergency-guides" className="space-y-4">
    {buildEmergencyGuides(answers).map((guide) => (
      <section key={guide.id} className={`rounded-2xl border-2 p-5 print-page ${guide.urgent ? 'border-red-200 bg-red-50/60' : 'border-primary/20 bg-card'}`}>
        <h3 className="font-black text-foreground font-display text-lg leading-tight mb-3">{guide.title}</h3>
        <ul className="space-y-2 list-disc pl-5">
          {guide.items.map((item) => <li key={item} className="text-sm text-foreground leading-relaxed">{item}</li>)}
        </ul>
      </section>
    ))}
  </div>
);

export default EmergencyGuides;
