"use client";

// Three-step guide shown on every M-Pesa waiting screen.
// Step 1 is always "active" (the customer's immediate action).
interface Step { icon: string; title: string; body: string; }

interface Props {
  amount: string;
  activeStep?: 0 | 1 | 2;
  // Caller passes theme classes for active/inactive step cards.
  activeClass?: string;
  inactiveClass?: string;
}

export function MpesaSteps({
  amount,
  activeStep = 0,
  activeClass = "bg-white/15 ring-2 ring-white/50",
  inactiveClass = "bg-white/8 opacity-60",
}: Props) {
  const steps: Step[] = [
    {
      icon: "phone_iphone",
      title: "The pop-up appears",
      body: "Unlock your phone screen",
    },
    {
      icon: "pin",
      title: "Enter your PIN",
      body: `Confirm ${amount} on M-Pesa`,
    },
    {
      icon: "mark_email_read",
      title: "Get your SMS receipt",
      body: "Instant confirmation here",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-3" role="list" aria-label="M-Pesa payment steps">
      {steps.map((s, i) => (
        <div
          key={i}
          role="listitem"
          className={`flex flex-col items-center gap-2 rounded-xl p-3 text-center transition-all ${
            i === activeStep ? activeClass : inactiveClass
          }`}
        >
          <span
            className="material-symbols-outlined text-2xl"
            aria-hidden="true"
          >
            {s.icon}
          </span>
          <div>
            <p className="text-xs font-semibold leading-tight">{s.title}</p>
            <p className="mt-0.5 text-[11px] opacity-75 leading-tight">{s.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
