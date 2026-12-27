import { CheckCircle2, Compass, ShieldCheck, Sliders } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface MachineSetupBasicsModalProps {
  open: boolean;
  onClose: () => void;
}

export function MachineSetupBasicsModal({
  open,
  onClose,
}: MachineSetupBasicsModalProps) {
  return (
    <Modal
      id="machine-setup-basics-modal"
      open={open}
      onClose={onClose}
      title="Machine Setup Basics"
      subtitle="100% offline beginner cheat sheet — no signal needed."
      footer={
        <Button variant="primary" fullWidth onClick={onClose}>
          Got It
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Pivot Dot Rule */}
        <section className="p-4 rounded-2xl bg-obsidian-950 border border-cadence-500/30 space-y-3">
          <div className="flex items-center gap-2 text-cadence-400">
            <Compass className="w-4 h-4 shrink-0" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              The Pivot Dot Rule
            </h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Most gym machines mark their mechanical axis of rotation with a{' '}
            <strong className="text-cadence-300">
              colored dot, sticker, or triangle
            </strong>
            . Line up your <strong>working joint</strong> right next to that dot so
            the pad tracks naturally without grinding your joint:
          </p>

          {/* Compact inline SVG Pivot Dot Diagrams */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {/* Knee Alignment */}
            <div className="p-2.5 rounded-xl bg-obsidian-900 border border-white/10 text-center space-y-1.5">
              <svg
                viewBox="0 0 80 64"
                className="w-full h-14 mx-auto"
                aria-label="Knee joint aligned with machine pivot dot"
              >
                <rect x="10" y="34" width="38" height="7" rx="3" fill="#28333A" />
                <line x1="48" y1="36" x2="64" y2="54" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
                <line x1="18" y1="32" x2="48" y2="32" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <line x1="48" y1="32" x2="58" y2="54" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <circle cx="48" cy="34" r="7" fill="none" stroke="#A3E635" strokeWidth="2.5" />
                <circle cx="48" cy="34" r="3" fill="#A3E635" />
              </svg>
              <p className="text-[11px] font-bold text-white leading-tight">
                Knee Joint
              </p>
              <p className="text-[10px] text-slate-400 leading-tight">
                Leg Ext / Curl
              </p>
            </div>

            {/* Hip Crease Alignment */}
            <div className="p-2.5 rounded-xl bg-obsidian-900 border border-white/10 text-center space-y-1.5">
              <svg
                viewBox="0 0 80 64"
                className="w-full h-14 mx-auto"
                aria-label="Hip crease aligned with pad edge and pivot"
              >
                <line x1="14" y1="54" x2="36" y2="34" stroke="#28333A" strokeWidth="7" strokeLinecap="round" />
                <line x1="20" y1="48" x2="42" y2="28" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <line x1="42" y1="28" x2="64" y2="16" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <circle cx="42" cy="28" r="7" fill="none" stroke="#A3E635" strokeWidth="2.5" />
                <circle cx="42" cy="28" r="3" fill="#A3E635" />
              </svg>
              <p className="text-[11px] font-bold text-white leading-tight">
                Hip Crease
              </p>
              <p className="text-[10px] text-slate-400 leading-tight">
                Back Ext / Thrust
              </p>
            </div>

            {/* Shoulder Alignment */}
            <div className="p-2.5 rounded-xl bg-obsidian-900 border border-white/10 text-center space-y-1.5">
              <svg
                viewBox="0 0 80 64"
                className="w-full h-14 mx-auto"
                aria-label="Shoulder joint aligned with lateral raise or chest fly pivot"
              >
                <rect x="33" y="22" width="14" height="32" rx="4" fill="#28333A" />
                <circle cx="40" cy="14" r="6" fill="#E2E8F0" />
                <line x1="28" y1="26" x2="52" y2="26" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <line x1="52" y1="26" x2="68" y2="42" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
                <circle cx="52" cy="26" r="7" fill="none" stroke="#A3E635" strokeWidth="2.5" />
                <circle cx="52" cy="26" r="3" fill="#A3E635" />
              </svg>
              <p className="text-[11px] font-bold text-white leading-tight">
                Shoulder
              </p>
              <p className="text-[10px] text-slate-400 leading-tight">
                Lat Raise / Fly
              </p>
            </div>
          </div>

          <ul className="space-y-1.5 text-xs text-slate-300 pt-1">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-cadence-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Leg Extension / Curl:</strong> Seat
                depth so your knee crease lines up with the side pivot dot.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-cadence-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Back Ext / Hip Thrust:</strong> Pad
                just below your hip crease so you hinge cleanly from the hips.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-cadence-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Lateral Raise / Chest Fly:</strong>{' '}
                Seat height so handles sit at mid-chest or shoulder pivot level.
              </span>
            </li>
          </ul>
        </section>

        {/* Pin & Lever Quick Guide */}
        <section className="p-4 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2.5">
          <div className="flex items-center gap-2 text-slate-200">
            <Sliders className="w-4 h-4 text-cadence-400 shrink-0" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Pin &amp; Lever Quick Guide
            </h3>
          </div>
          <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
            <div className="flex items-start gap-2.5">
              <span className="w-3 h-3 rounded-full bg-amber-400 shrink-0 mt-1" />
              <p>
                <strong className="text-white">Yellow / Red pull-pins:</strong>{' '}
                Adjust seat height, back pad depth, or starting range of motion.
                Always verify the pin clicks fully into a hole before sitting back.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-3 h-3 rounded-full bg-cadence-400 shrink-0 mt-1" />
              <p>
                <strong className="text-white">Top-of-stack micro-weights:</strong>{' '}
                Flip down small <span className="font-mono">+2.5 / +5 / +7.5 lb</span>{' '}
                plates or dial add-on weights sitting on top of the stack for smaller
                jumps.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-3 h-3 rounded-full bg-sky-400 shrink-0 mt-1" />
              <p>
                <strong className="text-white">Assisted Dip / Pull-Up pin:</strong>{' '}
                More pin weight = <em>more</em> help (easier). Lowering the pin earns
                a stronger effective-load PR in Cadence!
              </p>
            </div>
          </div>
        </section>

        {/* First-Rep Safety Check */}
        <section className="p-4 rounded-2xl bg-emeraldset-500/10 border border-emeraldset-500/35 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emeraldset-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emeraldset-400">
              First-Rep Safety Check
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              Always test full range of motion on the{' '}
              <strong>lightest pin or unloaded sled</strong> on Rep 1 before
              loading your working weight. Use{' '}
              <strong className="text-white">Scan Machine</strong> to save your
              exact knob numbers offline for next time.
            </p>
          </div>
        </section>
      </div>
    </Modal>
  );
}
