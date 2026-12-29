import { motion } from "motion/react";
import { CalendarCheck2, CheckCircle2, HeartPulse, ShieldPlus } from "lucide-react";

function AuthHealthcareIllustration({ compact = false }) {
  return (
    <div
      className={`auth-scene${compact ? " auth-scene-compact" : ""}`}
      aria-hidden="true"
    >
      {/* Floating notification card 1 */}
      <motion.div
        className="auth-float-card auth-float-top"
        initial={{ opacity: 0, y: 12, x: -6 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ duration: 0.65, delay: 0.25, ease: "easeOut" }}
      >
        <span className="auth-float-icon sage">
          <CalendarCheck2 size={14} />
        </span>
        <div>
          <strong>Appointment Confirmed</strong>
          <small>Online booking ready</small>
        </div>
      </motion.div>

      {/* Center custom SVG healthcare illustration */}
      <motion.div
        className="auth-svg-wrap"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
      >
        <svg
          viewBox="0 0 360 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="auth-hero-svg"
        >
          {/* Soft ambient backdrop halo */}
          <ellipse cx="180" cy="118" rx="146" ry="86" fill="rgba(232,243,241,0.1)" />

          {/* Floating medical cross badge (top right) */}
          <g className="auth-float-slow">
            <rect x="274" y="22" width="44" height="44" rx="13" fill="rgba(255,255,255,0.16)" stroke="rgba(232,243,241,0.28)" />
            <path d="M296 34V54M286 44H306" stroke="#E8F3F1" strokeWidth="4" strokeLinecap="round" />
          </g>

          {/* Doctor consultation card backdrop */}
          <rect x="74" y="42" width="212" height="148" rx="22" fill="rgba(255,255,255,0.12)" stroke="rgba(232,243,241,0.24)" />

          {/* Doctor silhouette (left) */}
          <circle cx="132" cy="96" r="21" fill="#E8F3F1" />
          <path d="M98 156C98 134 113 121 132 121C151 121 166 134 166 156V168H98V156Z" fill="#FFFFFF" />
          {/* Doctor coat collar & stethoscope */}
          <path d="M122 122L132 138L142 122" stroke="#173F46" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M124 128C118 140 121 151 130 151C139 151 142 140 137 128" stroke="#72B7A8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="130" cy="153" r="3.5" fill="#173F46" />

          {/* Medical clipboard held by doctor */}
          <rect x="148" y="114" width="38" height="48" rx="6" fill="#E8F3F1" stroke="#173F46" strokeWidth="2" />
          <rect x="159" y="109" width="16" height="8" rx="3" fill="#E9B96E" />
          <path d="M155 127H179M155 136H174M155 145H170" stroke="#173F46" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />

          {/* Patient silhouette (right) */}
          <circle cx="232" cy="100" r="18" fill="#B9DCD3" />
          <path d="M204 158C204 138 216 126 232 126C248 126 260 138 260 158V168H204V158Z" fill="#72B7A8" />
          <circle cx="232" cy="144" r="3" fill="#E8F3F1" opacity="0.75" />

          {/* Consultation speech pill */}
          <g className="auth-float-alt">
            <rect x="180" y="58" width="66" height="22" rx="11" fill="#E9B96E" />
            <circle cx="195" cy="69" r="3" fill="#173F46" />
            <path d="M205 69H233" stroke="#173F46" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* Animated heartbeat / ECG wave across bottom card */}
          <rect x="92" y="160" width="176" height="20" rx="10" fill="rgba(23,63,70,0.48)" />
          <path
            d="M104 170H142L151 159L161 180L170 163L177 170H202L211 162L219 176L226 170H256"
            stroke="#72B7A8"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="auth-ecg-path"
          />

          {/* Decorative floating calendar icon (left) */}
          <g className="auth-float-slow-rev">
            <rect x="28" y="88" width="40" height="40" rx="12" fill="rgba(232,243,241,0.16)" stroke="rgba(232,243,241,0.26)" />
            <rect x="38" y="100" width="20" height="18" rx="4" stroke="#E8F3F1" strokeWidth="2" />
            <path d="M38 106H58M44 97V102M52 97V102" stroke="#E9B96E" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Small floating heart pulse dot */}
          <circle cx="304" cy="144" r="6" fill="#E9B96E" className="auth-pulse-dot" />
          <circle cx="52" cy="158" r="4" fill="#72B7A8" className="auth-pulse-dot" />
        </svg>
      </motion.div>

      {/* Floating notification card 2 */}
      <motion.div
        className="auth-float-card auth-float-bottom"
        initial={{ opacity: 0, y: 12, x: 6 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ duration: 0.65, delay: 0.4, ease: "easeOut" }}
      >
        <span className="auth-float-icon amber">
          <HeartPulse size={14} />
        </span>
        <div>
          <strong>Live Queue Updates</strong>
          <small>Know when it&apos;s your turn</small>
        </div>
        <CheckCircle2 size={14} className="auth-float-check" />
      </motion.div>

      {!compact && (
        <div className="auth-scene-caption">
          <ShieldPlus size={14} />
          <span>Trusted clinical workflow for hospitals &amp; patients</span>
        </div>
      )}
    </div>
  );
}

export default AuthHealthcareIllustration;
