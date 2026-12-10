import { useRef } from 'react';
import {
  GUARDIAN_BACKPACKS,
  GUARDIAN_HAIR_COLORS,
  GUARDIAN_HAIRSTYLES,
  GUARDIAN_HATS,
  GUARDIAN_OUTFITS,
  GUARDIAN_SKIN_TONES,
} from '../../preview/guardianPreviewData';
import { useGuardianPreviewStore } from '../../preview/guardianPreviewStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export interface GuardianAvatarModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

/**
 * Inclusive Young Forest Ranger Avatar Customizer:
 * Skin tones, hairstyles, hair colors, conservation field outfits, hats, and backpacks.
 */
export function GuardianAvatarModal({ isOpen, onClose }: GuardianAvatarModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const startBtnRef = useRef<HTMLButtonElement | null>(null);

  const avatar = useGuardianPreviewStore((s) => s.avatar);
  const hasCompletedIntro = useGuardianPreviewStore((s) => s.hasCompletedIntro);
  const updateAvatar = useGuardianPreviewStore((s) => s.updateAvatar);
  const completeIntro = useGuardianPreviewStore((s) => s.completeIntro);

  useDialogAccessibility(isOpen, dialogRef, startBtnRef, onClose);
  if (!isOpen) return null;

  const skin =
    GUARDIAN_SKIN_TONES.find((s) => s.id === avatar.skinTone) ?? GUARDIAN_SKIN_TONES[2];
  const hair =
    GUARDIAN_HAIR_COLORS.find((h) => h.id === avatar.hairColor) ??
    GUARDIAN_HAIR_COLORS[1];
  const outfit =
    GUARDIAN_OUTFITS.find((o) => o.id === avatar.outfit) ?? GUARDIAN_OUTFITS[0];

  const skinCss = skin?.cssHex ?? '#d99b6c';
  const blushCss = skin?.blushCss ?? '#c67355';
  const hairCss = hair?.cssHex ?? '#5c3a25';
  const outfitCss = outfit?.cssHex ?? '#2d6a4f';

  return (
    <div
      className="modal-backdrop gp-modal-backdrop"
      data-testid="gp-avatar-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && hasCompletedIntro) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card modal-card-wide gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-avatar-title"
        aria-describedby="gp-avatar-story"
        data-testid="gp-avatar-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">Young Forest Ranger • Conservation Avatar</span>
            <h2 id="gp-avatar-title" className="modal-title">
              Customize Your Forest Guardian
            </h2>
          </div>
          {hasCompletedIntro && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              data-testid="gp-avatar-close-btn"
            >
              Close
            </button>
          )}
        </div>

        <p id="gp-avatar-story" className="gp-story-intro">
          Explore six connected woodland zones across Whispering Woods, clear natural
          obstacles with your free Shovel, nurture native trees with timed care, and
          welcome back protected wildlife!
        </p>

        <div className="gp-avatar-layout">
          <div className="gp-avatar-preview-box" aria-hidden="true">
            <svg viewBox="0 0 140 155" className="gp-avatar-svg">
              {/* Soft ground shadow */}
              <ellipse cx="70" cy="138" rx="38" ry="10" fill="rgba(20,38,26,0.22)" />

              {/* Backpack behind ranger */}
              {avatar.backpack === 'field_pack' && (
                <>
                  <rect x="33" y="68" width="22" height="36" rx="8" fill="#7c5334" />
                  <rect x="36" y="72" width="16" height="12" rx="4" fill="#a67449" />
                  <circle cx="44" cy="84" r="3" fill="#e9a825" />
                </>
              )}
              {avatar.backpack === 'seed_satchel' && (
                <>
                  <rect x="36" y="80" width="20" height="24" rx="6" fill="#9c6639" />
                  <ellipse cx="46" cy="79" rx="8" ry="5" fill="#52b788" />
                </>
              )}
              {avatar.backpack === 'solar_kit' && (
                <>
                  <rect x="33" y="68" width="22" height="34" rx="6" fill="#3a4d5c" />
                  <rect x="36" y="72" width="16" height="20" rx="3" fill="#38bdf8" />
                </>
              )}
              {avatar.backpack === 'binoculars_pack' && (
                <>
                  <rect x="34" y="70" width="21" height="32" rx="6" fill="#4a5d4e" />
                  <circle cx="41" cy="91" r="4.5" fill="#262d28" />
                  <circle cx="49" cy="91" r="4.5" fill="#262d28" />
                </>
              )}

              {/* Trail boots & trousers */}
              <rect x="53" y="118" width="13" height="17" rx="5" fill="#3f2e22" />
              <rect x="74" y="118" width="13" height="17" rx="5" fill="#3f2e22" />
              <rect x="54" y="102" width="32" height="20" rx="6" fill="#6b5c49" />

              {/* Ranger field shirt + layered vest/jacket */}
              <rect x="50" y="66" width="40" height="40" rx="11" fill="#f4ebd9" />
              <rect x="48" y="66" width="15" height="40" rx="6" fill={outfitCss} />
              <rect x="77" y="66" width="15" height="40" rx="6" fill={outfitCss} />
              {/* Kerchief & conservation pin */}
              <polygon points="58,69 82,69 70,82" fill="#e9a825" />
              <circle cx="83" cy="79" r="4.2" fill="#52b788" />
              {/* Arms & hands */}
              <rect x="40" y="70" width="11" height="24" rx="5" fill={outfitCss} />
              <rect x="89" y="70" width="11" height="24" rx="5" fill={outfitCss} />
              <circle cx="45.5" cy="96" r="5.5" fill={skinCss} />
              <circle cx="94.5" cy="96" r="5.5" fill={skinCss} />

              {/* Back hair layer */}
              {avatar.hairstyle === 'long_flowing' && (
                <rect x="46" y="42" width="48" height="36" rx="14" fill={hairCss} />
              )}
              {avatar.hairstyle === 'wavy_bob' && (
                <ellipse cx="70" cy="52" rx="26" ry="18" fill={hairCss} />
              )}
              {avatar.hairstyle === 'ranger_braid' && (
                <>
                  <circle cx="51" cy="58" r="7" fill={hairCss} />
                  <circle cx="49" cy="68" r="6" fill={hairCss} />
                  <circle cx="51" cy="77" r="4.8" fill={hairCss} />
                </>
              )}

              {/* Head & expressive eyes */}
              <circle cx="70" cy="46" r="20" fill={skinCss} />
              {/* Top hair */}
              {avatar.hairstyle === 'curly_puff' && (
                <>
                  <circle cx="56" cy="33" r="11" fill={hairCss} />
                  <circle cx="70" cy="28" r="12.5" fill={hairCss} />
                  <circle cx="84" cy="33" r="11" fill={hairCss} />
                </>
              )}
              {avatar.hairstyle === 'spiky_crop' && (
                <>
                  <ellipse cx="70" cy="33" rx="20" ry="10" fill={hairCss} />
                  <polygon points="56,30 65,16 72,30" fill={hairCss} />
                  <polygon points="69,30 78,18 85,32" fill={hairCss} />
                </>
              )}
              {avatar.hairstyle !== 'curly_puff' && avatar.hairstyle !== 'spiky_crop' && (
                <ellipse cx="70" cy="34" rx="21" ry="11" fill={hairCss} />
              )}

              {/* Eyes, shine, rosy cheeks, friendly smile */}
              <circle cx="63" cy="46" r="3" fill="#1f1916" />
              <circle cx="77" cy="46" r="3" fill="#1f1916" />
              <circle cx="62" cy="44.8" r="1.1" fill="#ffffff" />
              <circle cx="76" cy="44.8" r="1.1" fill="#ffffff" />
              <circle cx="57" cy="51" r="3.4" fill={blushCss} opacity="0.45" />
              <circle cx="83" cy="51" r="3.4" fill={blushCss} opacity="0.45" />
              <path
                d="M64 54 Q70 59 76 54"
                stroke="#5c3621"
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              />

              {/* Hat */}
              {avatar.hat === 'ranger_brim' && (
                <>
                  <ellipse cx="70" cy="31" rx="29" ry="7.5" fill="#8c6239" />
                  <rect x="53" y="16" width="34" height="16" rx="7" fill="#a67449" />
                  <rect x="53" y="26" width="34" height="4.5" fill={outfitCss} />
                </>
              )}
              {avatar.hat === 'sprout_beanie' && (
                <>
                  <ellipse cx="70" cy="30" rx="21" ry="11" fill={outfitCss} />
                  <ellipse cx="64" cy="18" rx="7" ry="4" fill="#74c69d" />
                  <ellipse cx="76" cy="18" rx="7" ry="4" fill="#74c69d" />
                </>
              )}
              {avatar.hat === 'acorn_beret' && (
                <>
                  <ellipse cx="70" cy="29" rx="24" ry="9" fill="#6e472b" />
                  <rect x="67.5" y="15" width="5" height="9" rx="2.5" fill="#4a2e1b" />
                </>
              )}
            </svg>
            <strong className="gp-avatar-name-preview">
              Ranger {avatar.name.trim() || 'Rowan'}
            </strong>
          </div>

          <div className="gp-avatar-controls">
            <label className="gp-field-label" htmlFor="gp-guardian-name">
              Guardian Name
              <input
                id="gp-guardian-name"
                type="text"
                maxLength={18}
                value={avatar.name}
                onChange={(e) => updateAvatar({ name: e.target.value })}
                className="gp-text-input"
                data-testid="gp-avatar-name-input"
              />
            </label>

            <div className="gp-option-group">
              <span className="gp-field-label">Skin Tone</span>
              <div className="gp-pill-row">
                {GUARDIAN_SKIN_TONES.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    className={`btn gp-choice-chip ${
                      avatar.skinTone === tone.id ? 'gp-choice-chip-active' : ''
                    }`}
                    aria-pressed={avatar.skinTone === tone.id}
                    data-testid={`gp-skin-${tone.id}`}
                    onClick={() => updateAvatar({ skinTone: tone.id })}
                  >
                    <span
                      className="gp-swatch"
                      style={{ backgroundColor: tone.cssHex }}
                      aria-hidden="true"
                    />
                    {tone.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="gp-option-group">
              <span className="gp-field-label">Hairstyle &amp; Color</span>
              <div className="gp-pill-row">
                {GUARDIAN_HAIRSTYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    className={`btn gp-choice-chip ${
                      avatar.hairstyle === style.id ? 'gp-choice-chip-active' : ''
                    }`}
                    aria-pressed={avatar.hairstyle === style.id}
                    data-testid={`gp-hair-${style.id}`}
                    onClick={() => updateAvatar({ hairstyle: style.id })}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
              <div className="gp-pill-row">
                {GUARDIAN_HAIR_COLORS.map((hc) => (
                  <button
                    key={hc.id}
                    type="button"
                    className={`btn gp-choice-chip ${
                      avatar.hairColor === hc.id ? 'gp-choice-chip-active' : ''
                    }`}
                    aria-pressed={avatar.hairColor === hc.id}
                    data-testid={`gp-haircolor-${hc.id}`}
                    onClick={() => updateAvatar({ hairColor: hc.id })}
                  >
                    <span
                      className="gp-swatch"
                      style={{ backgroundColor: hc.cssHex }}
                      aria-hidden="true"
                    />
                    {hc.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="gp-option-group">
              <span className="gp-field-label">Field Outfit</span>
              <div className="gp-pill-row">
                {GUARDIAN_OUTFITS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className={`btn gp-choice-chip ${
                      avatar.outfit === o.id ? 'gp-choice-chip-active' : ''
                    }`}
                    aria-pressed={avatar.outfit === o.id}
                    data-testid={`gp-outfit-${o.id}`}
                    onClick={() => updateAvatar({ outfit: o.id })}
                  >
                    <span
                      className="gp-swatch"
                      style={{ backgroundColor: o.cssHex }}
                      aria-hidden="true"
                    />
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="gp-option-group">
              <span className="gp-field-label">Hat &amp; Backpack</span>
              <div className="gp-pill-row">
                {GUARDIAN_HATS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className={`btn gp-choice-chip ${
                      avatar.hat === h.id ? 'gp-choice-chip-active' : ''
                    }`}
                    aria-pressed={avatar.hat === h.id}
                    data-testid={`gp-hat-${h.id}`}
                    onClick={() => updateAvatar({ hat: h.id })}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              <div className="gp-pill-row">
                {GUARDIAN_BACKPACKS.map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    className={`btn gp-choice-chip ${
                      avatar.backpack === bp.id ? 'gp-choice-chip-active' : ''
                    }`}
                    aria-pressed={avatar.backpack === bp.id}
                    data-testid={`gp-pack-${bp.id}`}
                    onClick={() => updateAvatar({ backpack: bp.id })}
                  >
                    {bp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="victory-actions">
          <button
            ref={startBtnRef}
            type="button"
            className="btn btn-primary gp-cta-btn"
            onClick={completeIntro}
            data-testid="gp-enter-woods-btn"
          >
            {hasCompletedIntro ? 'Save Guardian Look' : 'Explore Whispering Woods'}
          </button>
        </div>
      </div>
    </div>
  );
}
