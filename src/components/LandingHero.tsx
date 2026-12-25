import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { PawPrint, Clock, Shield, Sparkles, Utensils, Activity, Droplets, Heart, AlertTriangle } from 'lucide-react';
type Props = {
  onStart: () => void;
};

const badges = [
  { icon: Clock, text: 'Under 2 min' },
  { icon: Shield, text: 'Breed-specific' },
  { icon: Sparkles, text: 'Tailored to your dog' },
];

const coverageItems = [
  { icon: Utensils, text: 'Feeding routine' },
  { icon: Activity, text: 'Exercise limits' },
  { icon: Droplets, text: 'Grooming cadence' },
  { icon: Heart, text: 'Skin & breathing care' },
  { icon: AlertTriangle, text: 'Risk watchouts' },
];

const audienceTags = ['Puppies', 'Adults', 'Seniors', 'First-time owners', 'Hot climates'];

const LandingHero = ({ onStart }: Props) => (
  <div className="relative min-h-screen flex flex-col items-center justify-center px-5 py-10 md:py-16">
      <a href="/account" className="absolute top-1 right-2 inline-flex min-h-11 items-center px-3 text-xs font-bold text-muted-foreground hover:text-foreground">
        Account
      </a>
    <div className="max-w-lg w-full text-center space-y-6 flex flex-col">
      {/* Hero image */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto w-36 h-36 md:w-48 md:h-48"
      >
        <div className="absolute inset-0 rounded-full bg-secondary/20 blur-2xl" />
        <motion.img
          src="/frenchie-hero.webp"
          alt="French Bulldog illustration"
          width={384}
          height={384}
          className="relative w-full h-full object-contain drop-shadow-xl"
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>

      {/* Authority badge */}
      <div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-primary bg-secondary/10 px-3 py-1.5 rounded-full border border-secondary/20">
          From the team behind FrenchyFab
        </span>
      </div>

      {/* Copy */}
      <div className="space-y-3">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-foreground leading-tight font-display">
          Get Your Frenchie's{' '}
          <span className="text-gradient">Personalized Care Plan</span>{' '}
          in Under 2 Minutes
        </h1>
        <p className="text-muted-foreground text-sm md:text-base leading-relaxed max-w-md mx-auto">
          Build a breed-specific routine for feeding, exercise, skin care, heat safety, and health watchouts, based on your French Bulldog's age, lifestyle, and needs.
        </p>
      </div>

      {/* What it covers */}
      <div className="order-2 md:order-none flex flex-wrap items-center justify-center gap-2">
        {coverageItems.map(({ icon: Icon, text }) => (
          <div key={text} className="flex items-center gap-1.5 text-xs font-bold text-foreground/85 bg-muted/70 px-2.5 py-1.5 rounded-lg border border-border/60">
            <Icon className="w-3.5 h-3.5 text-secondary" />
            {text}
          </div>
        ))}
      </div>

      {/* Badges */}
      <div className="order-2 md:order-none flex items-center justify-center gap-3 md:gap-4">
        {badges.map(({ icon: Icon, text }) => (
          <div key={text} className="flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground">
            <Icon className="w-3.5 h-3.5 text-secondary" />
            <span className="font-semibold">{text}</span>
          </div>
        ))}
      </div>

      {/* Trust signals */}
      <div className="order-2 md:order-none flex items-center justify-center gap-2">
        <p className="text-xs text-muted-foreground">
          <span className="font-bold text-foreground">Free plan, no email needed</span> · Not a substitute for vet care
        </p>
      </div>

      {/* Who it's for */}
      <div className="order-2 md:order-none flex flex-wrap items-center justify-center gap-1.5">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mr-1">Built for:</span>
        {audienceTags.map(tag => (
          <span key={tag} className="text-[10px] font-bold text-foreground/80 bg-muted/50 px-2 py-0.5 rounded-full">
            {tag}
          </span>
        ))}
      </div>

      {/* CTA */}
      <div className="order-1 md:order-none space-y-2">
        <Button
          onClick={onStart}
          size="lg"
          className="w-full max-w-sm mx-auto text-base font-black gap-2.5 h-14 rounded-2xl premium-gradient text-primary-foreground hover:opacity-90 transition-opacity shadow-xl shadow-primary/20"
        >
          <PawPrint className="w-5 h-5" />
          Get My Free Plan
        </Button>
        <p className="text-[10px] text-muted-foreground">
          One-time result · Personalized to your answers
        </p>
      </div>

      {/* FrenchyFab link */}
      <p className="order-3 md:order-none text-[11px] text-muted-foreground">
        More breed-specific guides & product picks at{' '}
        <a href="https://frenchyfab.com" target="_blank" rel="noopener noreferrer" className="font-bold text-secondary hover:underline">
          FrenchyFab.com
        </a>
      </p>
    </div>
  </div>
);

export default LandingHero;
