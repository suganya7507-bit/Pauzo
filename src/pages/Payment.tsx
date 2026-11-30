import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Home,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { AlertBanner } from '../components/AlertBanner';
import { VoiceAssistant } from '../components/VoiceAssistant';
import { PaymentCheck } from '../components/PaymentCheck';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { DEMO_CONTACTS, DEMO_SAFE_WORDS, PAYMENT_PRESETS } from '../services/demoService';
import { extractSpokenNumber, parseVoiceIntent } from '../hooks/useVoiceCommands';
import { PaymentSafetyChecks, PaymentWorkflowState } from '../types/pauzo';

const INITIAL_CHECKS: PaymentSafetyChecks = {
  payeeCheck: 'waiting',
  amountCheck: 'waiting',
  safeWordCheck: 'waiting',
  pressureCheck: 'waiting',
};

export const Payment: React.FC = () => {
  const {
    settings,
    navigateTo,
    goHome,
    addHistoryEntry,
    askAndListen,
    speakPrompt,
    stopVoice,
    setTranscript,
    t,
  } = usePauzo();

  const [workflow, setWorkflow] = useState<PaymentWorkflowState>('collectingPayee');
  const [payee, setPayee] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [amountValue, setAmountValue] = useState<number | null>(null);
  const [isSavedPayee, setIsSavedPayee] = useState(false);

  const [triggeredLargeAmount, setTriggeredLargeAmount] = useState(false);
  const [triggeredNewPayee, setTriggeredNewPayee] = useState(false);

  const [checks, setChecks] = useState<PaymentSafetyChecks>(INITIAL_CHECKS);
  const [stepAttempts, setStepAttempts] = useState(0);
  const [stepError, setStepError] = useState('');
  const [showHandoffPanel, setShowHandoffPanel] = useState(false);

  const [confirmDialog, setConfirmDialog] = useState<'none' | 'trusted' | '1930' | 'noTrusted'>('none');
  const mountedRef = useRef(true);

  const determineSavedStatus = useCallback((name: string) => {
    const clean = name.trim().toLowerCase();
    const match = DEMO_CONTACTS.find((c) => c.name.toLowerCase() === clean);
    return match ? match.payeeStatus === 'saved' : false;
  }, []);

  const resetWorkflow = useCallback(() => {
    stopVoice();
    setWorkflow('collectingPayee');
    setPayee('');
    setAmountInput('');
    setAmountValue(null);
    setIsSavedPayee(false);
    setTriggeredLargeAmount(false);
    setTriggeredNewPayee(false);
    setChecks(INITIAL_CHECKS);
    setStepAttempts(0);
    setStepError('');
    setShowHandoffPanel(false);
    setTranscript('');
  }, [setTranscript, stopVoice]);

  // Check if launched from Home "Try Demo"
  useEffect(() => {
    mountedRef.current = true;
    const presetId = sessionStorage.getItem('pauzo_demo_preset');
    if (presetId) {
      sessionStorage.removeItem('pauzo_demo_preset');
      const preset = PAYMENT_PRESETS.find((p) => p.id === presetId);
      if (preset) {
        setPayee(preset.payee);
        setAmountValue(preset.amount);
        setAmountInput(String(preset.amount));
        setIsSavedPayee(preset.isSaved);
        setChecks(INITIAL_CHECKS);
        setWorkflow('reviewingDetails');
      }
    }
    return () => {
      mountedRef.current = false;
      stopVoice();
    };
  }, [stopVoice]);

  const pausePayment = useCallback(
    async (reasonMessage?: string, openSafetyAfter = false) => {
      stopVoice();
      if (payee.trim()) {
        addHistoryEntry({
          category: 'payment',
          title: `Payment to ${payee.trim()}`,
          contactName: payee.trim(),
          amount: amountValue ?? undefined,
          status: 'Paused',
        });
      }
      if (openSafetyAfter) {
        sessionStorage.setItem('pauzo_coercion_paused', '1');
        await speakPrompt(t('payment_paused_coercion_note'));
        if (mountedRef.current) {
          navigateTo('safety');
        }
        return;
      }
      setStepError(reasonMessage || '');
      setWorkflow('paused');
      await speakPrompt(t('payment_paused_alert'));
    },
    [addHistoryEntry, amountValue, navigateTo, payee, speakPrompt, stopVoice, t]
  );

  const cancelPayment = useCallback(async () => {
    stopVoice();
    if (payee.trim()) {
      addHistoryEntry({
        category: 'payment',
        title: `Payment to ${payee.trim()}`,
        contactName: payee.trim(),
        amount: amountValue ?? undefined,
        status: 'Cancelled',
      });
    }
    setWorkflow('cancelled');
  }, [addHistoryEntry, amountValue, payee, stopVoice]);

  // Preset quick fill (never skips checks)
  const handleQuickFill = (presetPayee: string, presetAmount: number, saved: boolean) => {
    stopVoice();
    setPayee(presetPayee);
    setAmountValue(presetAmount);
    setAmountInput(String(presetAmount));
    setIsSavedPayee(saved);
    setChecks(INITIAL_CHECKS);
    setTriggeredLargeAmount(false);
    setTriggeredNewPayee(false);
    setStepAttempts(0);
    setStepError('');
    setWorkflow('reviewingDetails');
  };

  // Transition helpers
  const proceedFromDetailsReview = useCallback(async () => {
    if (!payee.trim() || !amountValue || amountValue <= 0) {
      setWorkflow('collectingPayee');
      return;
    }
    const saved = determineSavedStatus(payee);
    setIsSavedPayee(saved);

    const isLarge = amountValue >= settings.largeAmountLimit;
    const isNew = !saved;

    setTriggeredLargeAmount(isLarge);
    setTriggeredNewPayee(isNew);
    setStepAttempts(0);
    setStepError('');

    if (isLarge) {
      setWorkflow('largeAmountWarning');
      return;
    }
    if (isNew) {
      setWorkflow('newPayeeWarning');
      return;
    }
    // Start 4 safety checks at Check 1
    setChecks({
      payeeCheck: 'active',
      amountCheck: 'waiting',
      safeWordCheck: 'waiting',
      pressureCheck: 'waiting',
    });
    setWorkflow('checkingPayee');
  }, [amountValue, determineSavedStatus, payee, settings.largeAmountLimit]);

  const startFourChecks = useCallback(() => {
    setStepAttempts(0);
    setStepError('');
    setChecks({
      payeeCheck: 'active',
      amountCheck: 'waiting',
      safeWordCheck: 'waiting',
      pressureCheck: 'waiting',
    });
    setWorkflow('checkingPayee');
  }, []);

  const advanceToSummaryOrFinal = useCallback(
    async (nextChecks: PaymentSafetyChecks) => {
      if (triggeredLargeAmount || triggeredNewPayee) {
        setWorkflow('finalConfirmation');
        return;
      }
      setChecks(nextChecks);
      setWorkflow('safetySummary');
      await speakPrompt(t('payment_summary_spoken'));
    },
    [speakPrompt, t, triggeredLargeAmount, triggeredNewPayee]
  );

  // Voice Prompt Triggers when workflow state changes (if Voice Guide ON)
  useEffect(() => {
    if (!settings.voiceGuide) return;
    let active = true;

    const narrateStep = async () => {
      if (workflow === 'collectingPayee') {
        await speakPrompt(t('payment_ask_payee'));
      } else if (workflow === 'collectingAmount') {
        await speakPrompt(t('payment_ask_amount'));
      } else if (workflow === 'reviewingDetails' && amountValue !== null) {
        await speakPrompt(t('payment_readback_prompt', { payee, amount: amountValue }));
      } else if (workflow === 'largeAmountWarning') {
        await speakPrompt(t('payment_warning_large_amount'));
      } else if (workflow === 'newPayeeWarning') {
        await speakPrompt(t('payment_warning_new_payee'));
      } else if (workflow === 'checkingPayee') {
        await speakPrompt(t('payment_check1_prompt'));
      } else if (workflow === 'checkingAmount') {
        await speakPrompt(t('payment_check2_prompt'));
      } else if (workflow === 'checkingSafeWord') {
        await speakPrompt(t('payment_check3_prompt'));
      } else if (workflow === 'checkingPressure') {
        await speakPrompt(t('payment_check4_prompt'));
      } else if (workflow === 'finalConfirmation') {
        await speakPrompt(t('payment_final_confirm_prompt'));
      } else if (workflow === 'safetySummary') {
        await speakPrompt(t('payment_summary_spoken'));
      }
    };

    if (active) {
      narrateStep();
    }
    return () => {
      active = false;
    };
    // Only trigger when workflow state transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflow]);

  // Handle Payee Submission
  const handlePayeeAnswer = (raw: string) => {
    const intent = parseVoiceIntent(raw);
    if (intent.type === 'cancel') return cancelPayment();
    if (intent.type === 'home') return goHome();

    const cleaned = raw
      .replace(/^(i want to pay|pay|to)\s+/i, '')
      .replace(/\s+\d+.*$/, '')
      .trim();

    if (!cleaned) {
      setStepError(t('payment_invalid_payee'));
      setStepAttempts((a) => a + 1);
      speakPrompt(t('payment_invalid_payee'));
      return;
    }

    // Check if user spoke both payee and amount (e.g., "Ramesh 500")
    const maybeAmt = extractSpokenNumber(raw);
    setPayee(cleaned);
    setIsSavedPayee(determineSavedStatus(cleaned));
    setChecks(INITIAL_CHECKS);
    setStepError('');
    setStepAttempts(0);

    if (maybeAmt && maybeAmt > 0) {
      setAmountValue(maybeAmt);
      setAmountInput(String(maybeAmt));
      setWorkflow('reviewingDetails');
    } else {
      setWorkflow('collectingAmount');
    }
  };

  // Handle Amount Submission
  const handleAmountAnswer = (raw: string) => {
    const intent = parseVoiceIntent(raw);
    if (intent.type === 'cancel') return cancelPayment();
    if (intent.type === 'home') return goHome();
    if (intent.type === 'back') {
      setWorkflow('collectingPayee');
      return;
    }

    const parsed = extractSpokenNumber(raw);
    if (parsed === null || parsed <= 0) {
      setStepError(t('payment_invalid_amount'));
      setStepAttempts((a) => a + 1);
      speakPrompt(t('payment_invalid_amount'));
      return;
    }

    setAmountValue(parsed);
    setAmountInput(String(parsed));
    setChecks(INITIAL_CHECKS);
    setStepError('');
    setStepAttempts(0);
    setWorkflow('reviewingDetails');
  };

  // Handle Check 1: Payee Name Verification
  const handleCheck1Answer = async (raw: string) => {
    const intent = parseVoiceIntent(raw);
    if (intent.type === 'cancel') return cancelPayment();
    if (intent.type === 'home') return goHome();

    const entered = raw.trim().toLowerCase();
    const expected = payee.trim().toLowerCase();

    if (entered && (entered === expected || entered.includes(expected) || expected.includes(entered))) {
      const nextChecks: PaymentSafetyChecks = {
        ...checks,
        payeeCheck: 'passed',
        amountCheck: 'active',
      };
      setChecks(nextChecks);
      setStepAttempts(0);
      setStepError('');
      setWorkflow('checkingAmount');
      return;
    }

    if (stepAttempts === 0) {
      setStepAttempts(1);
      setStepError(t('payment_check1_mismatch'));
      await speakPrompt(t('payment_check1_mismatch'));
    } else {
      setChecks((prev) => ({ ...prev, payeeCheck: 'failed' }));
      await pausePayment(t('payment_check1_mismatch'));
    }
  };

  // Handle Check 2: Amount Verification
  const handleCheck2Answer = async (raw: string) => {
    const intent = parseVoiceIntent(raw);
    if (intent.type === 'cancel') return cancelPayment();
    if (intent.type === 'home') return goHome();

    const spokenAmt = extractSpokenNumber(raw);
    if (spokenAmt !== null && amountValue !== null && spokenAmt === amountValue) {
      const nextChecks: PaymentSafetyChecks = {
        ...checks,
        amountCheck: 'passed',
        safeWordCheck: 'active',
      };
      setChecks(nextChecks);
      setStepAttempts(0);
      setStepError('');
      setWorkflow('checkingSafeWord');
      return;
    }

    if (stepAttempts === 0) {
      setStepAttempts(1);
      setStepError(t('payment_check2_mismatch'));
      await speakPrompt(t('payment_check2_mismatch'));
    } else {
      setChecks((prev) => ({ ...prev, amountCheck: 'failed' }));
      await pausePayment(t('payment_check2_mismatch'));
    }
  };

  // Handle Check 3: Demo Safe Word (STRICT PRIVACY: NEVER spoken, NEVER shown, NEVER logged)
  const handleCheck3Answer = async (raw: string) => {
    const intent = parseVoiceIntent(raw);
    if (intent.type === 'cancel') return cancelPayment();
    if (intent.type === 'home') return goHome();

    const normalized = raw.trim().toLowerCase();
    const accepted = DEMO_SAFE_WORDS[settings.language];
    const matched = accepted.some((w) => normalized === w.toLowerCase() || normalized.includes(w.toLowerCase()));

    // Immediately wipe transcript state
    setTranscript('');

    if (matched) {
      const nextChecks: PaymentSafetyChecks = {
        ...checks,
        safeWordCheck: 'passed',
        pressureCheck: 'active',
      };
      setChecks(nextChecks);
      setStepAttempts(0);
      setStepError('');
      setWorkflow('checkingPressure');
      return;
    }

    if (stepAttempts === 0) {
      setStepAttempts(1);
      setStepError(t('payment_check3_mismatch'));
      await speakPrompt(t('payment_check3_mismatch'));
    } else {
      setChecks((prev) => ({ ...prev, safeWordCheck: 'failed' }));
      await pausePayment(t('payment_check3_mismatch'));
    }
  };

  // Handle Check 4: Pressure & Coercion
  const handleCheck4Answer = async (choice: 'yes' | 'no' | 'raw', rawText?: string) => {
    let resolved: 'yes' | 'no' | 'unclear' = 'unclear';
    if (choice === 'yes') resolved = 'yes';
    else if (choice === 'no') resolved = 'no';
    else if (rawText) {
      const intent = parseVoiceIntent(rawText);
      if (intent.type === 'cancel') return cancelPayment();
      if (intent.type === 'home') return goHome();
      if (intent.type === 'yes') resolved = 'yes';
      else if (intent.type === 'no') resolved = 'no';
    }

    if (resolved === 'no') {
      const nextChecks: PaymentSafetyChecks = {
        ...checks,
        pressureCheck: 'passed',
      };
      setChecks(nextChecks);
      setStepAttempts(0);
      setStepError('');
      await advanceToSummaryOrFinal(nextChecks);
      return;
    }

    if (resolved === 'yes') {
      setChecks((prev) => ({ ...prev, pressureCheck: 'failed' }));
      await pausePayment(t('payment_paused_coercion_note'), true);
      return;
    }

    // Unclear: repeat once, then pause if still unclear (never treat silence/unclear as No)
    if (stepAttempts === 0) {
      setStepAttempts(1);
      setStepError(t('payment_check4_unclear'));
      await speakPrompt(t('payment_check4_unclear'));
    } else {
      setChecks((prev) => ({ ...prev, pressureCheck: 'failed' }));
      await pausePayment(t('payment_check4_unclear'));
    }
  };

  // Voice button handler per active step
  const handleStepVoiceAction = async () => {
    if (workflow === 'collectingPayee') {
      const res = await askAndListen(t('payment_ask_payee'), { forceSpeak: true });
      if (mountedRef.current && res.transcript) handlePayeeAnswer(res.transcript);
    } else if (workflow === 'collectingAmount') {
      const res = await askAndListen(t('payment_ask_amount'), { forceSpeak: true });
      if (mountedRef.current && res.transcript) handleAmountAnswer(res.transcript);
    } else if (workflow === 'reviewingDetails' && amountValue !== null) {
      const res = await askAndListen(t('payment_readback_prompt', { payee, amount: amountValue }), { forceSpeak: true });
      if (!mountedRef.current || !res.transcript) return;
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'yes') proceedFromDetailsReview();
      else if (intent.type === 'no' || intent.type === 'edit') {
        setChecks(INITIAL_CHECKS);
        setWorkflow('collectingPayee');
      }
    } else if (workflow === 'largeAmountWarning') {
      const res = await askAndListen(t('payment_warning_large_amount'), { forceSpeak: true });
      if (!mountedRef.current) return;
      const intent = parseVoiceIntent(res.transcript || '');
      if (intent.type === 'yes') {
        if (triggeredNewPayee) setWorkflow('newPayeeWarning');
        else startFourChecks();
      } else {
        await pausePayment();
      }
    } else if (workflow === 'newPayeeWarning') {
      const res = await askAndListen(t('payment_warning_new_payee'), { forceSpeak: true });
      if (!mountedRef.current) return;
      const intent = parseVoiceIntent(res.transcript || '');
      if (intent.type === 'yes') startFourChecks();
      else await pausePayment();
    } else if (workflow === 'checkingPayee') {
      const res = await askAndListen(t('payment_check1_prompt'), { forceSpeak: true });
      if (mountedRef.current && res.transcript) await handleCheck1Answer(res.transcript);
    } else if (workflow === 'checkingAmount') {
      const res = await askAndListen(t('payment_check2_prompt'), { forceSpeak: true });
      if (mountedRef.current && res.transcript) await handleCheck2Answer(res.transcript);
    } else if (workflow === 'checkingSafeWord') {
      const res = await askAndListen(t('payment_check3_prompt'), {
        maskTranscript: true,
        forceSpeak: true,
      });
      if (mountedRef.current && res.transcript) await handleCheck3Answer(res.transcript);
    } else if (workflow === 'checkingPressure') {
      const res = await askAndListen(t('payment_check4_prompt'), { forceSpeak: true });
      if (mountedRef.current) await handleCheck4Answer('raw', res.transcript);
    } else if (workflow === 'finalConfirmation') {
      const res = await askAndListen(t('payment_final_confirm_prompt'), { forceSpeak: true });
      if (!mountedRef.current) return;
      const intent = parseVoiceIntent(res.transcript || '');
      if (intent.type === 'yes') {
        setWorkflow('safetySummary');
        await speakPrompt(t('payment_summary_spoken'));
      } else {
        await pausePayment();
      }
    }
  };

  const allChecksPassed =
    checks.payeeCheck === 'passed' &&
    checks.amountCheck === 'passed' &&
    checks.safeWordCheck === 'passed' &&
    checks.pressureCheck === 'passed';

  const handleOpenTrustedPerson = () => {
    if (!settings.trustedPerson?.phone) {
      setConfirmDialog('noTrusted');
    } else {
      setConfirmDialog('trusted');
    }
  };

  const upiHandoffHref =
    payee && amountValue
      ? `upi://pay?pa=pauzo-demo@invalid&pn=${encodeURIComponent(payee)}&am=${amountValue}&cu=INR`
      : 'upi://pay?pa=pauzo-demo@invalid';

  return (
    <AppLayout pageTitle={t('payment_page_title')}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Permanent OTP / PIN Warning + Emergency Quick Buttons */}
        <div className="space-y-3">
          <AlertBanner tone="error" message={t('payment_never_share_banner')} />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 px-4 py-3">
            <p className="text-sm text-[#68647B] dark:text-[#C4BED9] flex-1 min-w-[220px]">
              {t('payment_demo_disclaimer')}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleOpenTrustedPerson}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>{t('payment_trusted_person_btn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDialog('1930')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D93636] hover:bg-[#B82828] text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>{t('payment_helpline_btn')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Optional Demo Quick-Fill (Only when collecting/reviewing details; never skips checks) */}
        {(workflow === 'collectingPayee' || workflow === 'collectingAmount' || workflow === 'reviewingDetails') && (
          <section className="rounded-3xl bg-[#F5F1FC] dark:bg-[#21183C] border border-[#4B1F91]/15 dark:border-[#6529B5]/35 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#4B1F91] dark:text-[#D9C8FF]">
              {t('payment_quick_fill_title')}
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {PAYMENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleQuickFill(preset.payee, preset.amount, preset.isSaved)}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-white dark:bg-[#171229] border border-[#4B1F91]/20 dark:border-white/15 text-[#171526] dark:text-white font-semibold text-sm hover:border-[#FF704D] transition-colors cursor-pointer tabular-nums"
                >
                  {preset.payee} — ₹{preset.amount.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Active Voice Assistant Panel (hidden on final simulated/paused/cancelled terminal cards) */}
        {!['safetySummary', 'simulatedPayment', 'paused', 'cancelled'].includes(workflow) && (
          <VoiceAssistant
            onSpeakAndListen={handleStepVoiceAction}
            onRepeat={handleStepVoiceAction}
            onBack={() => {
              if (workflow === 'collectingAmount') setWorkflow('collectingPayee');
              else if (workflow === 'reviewingDetails') {
                setChecks(INITIAL_CHECKS);
                setWorkflow('collectingAmount');
              } else {
                resetWorkflow();
              }
            }}
            onCancel={cancelPayment}
            hideTranscript={workflow === 'checkingSafeWord'}
            failedAttempts={stepAttempts}
          />
        )}

        {stepError && <AlertBanner tone="warning" message={stepError} />}

        {/* STEP 1A: COLLECT PAYEE */}
        {workflow === 'collectingPayee' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-4">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('payment_ask_payee')}</h2>

            <div className="flex flex-wrap gap-2">
              {DEMO_CONTACTS.slice(0, 3).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handlePayeeAnswer(c.name)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold text-sm cursor-pointer"
                >
                  {c.name} ({c.payeeStatus === 'saved' ? t('payment_saved_payee') : t('payment_new_payee')})
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handlePayeeAnswer(payee);
              }}
              className="space-y-3"
            >
              <label htmlFor="payee-name-input" className="block text-sm font-semibold text-[#68647B] dark:text-[#C4BED9]">
                {t('payment_payee_label')}
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="payee-name-input"
                  type="text"
                  value={payee}
                  onChange={(e) => setPayee(e.target.value)}
                  placeholder="Ramesh / Kumar / Unknown officer"
                  className="flex-1 min-h-[52px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-3 text-lg text-[#171526] dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold cursor-pointer"
                >
                  {t('continue_label')}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* STEP 1B: COLLECT AMOUNT */}
        {workflow === 'collectingAmount' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-4">
            <p className="text-sm font-semibold text-[#4B1F91] dark:text-[#D9C8FF]">
              {t('payment_payee_label')}: {payee}
            </p>
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">{t('payment_ask_amount')}</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAmountAnswer(amountInput);
              }}
              className="space-y-3"
            >
              <label htmlFor="payment-amount-input" className="block text-sm font-semibold text-[#68647B] dark:text-[#C4BED9]">
                {t('payment_amount_label')}
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="payment-amount-input"
                  type="number"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="500"
                  className="flex-1 min-h-[52px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-3 text-lg text-[#171526] dark:text-white tabular-nums"
                />
                <button
                  type="submit"
                  className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold cursor-pointer"
                >
                  {t('continue_label')}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* STEP 2: READ BACK DETAILS */}
        {workflow === 'reviewingDetails' && amountValue !== null && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-sm space-y-5">
            <h2 className="text-2xl font-bold text-[#171526] dark:text-white">
              {t('payment_readback_prompt', { payee, amount: amountValue.toLocaleString('en-IN') })}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] p-4">
                <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">{t('payment_payee_label')}</p>
                <p className="text-xl font-bold text-[#171526] dark:text-white mt-1">{payee}</p>
                <p className="text-xs font-semibold text-[#4B1F91] dark:text-[#D9C8FF] mt-1">
                  {isSavedPayee ? t('payment_saved_payee') : t('payment_new_payee')}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] p-4">
                <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">{t('payment_amount_label')}</p>
                <p className="text-2xl font-extrabold text-[#171526] dark:text-white mt-1 tabular-nums">
                  ₹{amountValue.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={proceedFromDetailsReview}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white text-lg font-bold cursor-pointer"
              >
                {t('yes')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setChecks(INITIAL_CHECKS);
                  setWorkflow('collectingPayee');
                }}
                className="min-h-[52px] px-6 py-3 rounded-2xl border border-[#4B1F91]/25 dark:border-white/25 text-[#171526] dark:text-white text-lg font-bold cursor-pointer"
              >
                {t('no')} / {t('edit')}
              </button>
            </div>
          </section>
        )}

        {/* STEP 3A: LARGE AMOUNT WARNING */}
        {workflow === 'largeAmountWarning' && (
          <section className="rounded-3xl bg-[#FFF9EB] dark:bg-[#2C210C] border-2 border-[#F4B740] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-8 h-8 text-[#B57B00] dark:text-[#F4B740] shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-[#593D00] dark:text-[#FFE099]">
                  {t('payment_warning_large_amount')}
                </h2>
                <p className="text-base font-semibold text-[#7A5100] dark:text-[#FCD47E] tabular-nums">
                  {payee} · ₹{amountValue?.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  if (triggeredNewPayee) setWorkflow('newPayeeWarning');
                  else startFourChecks();
                }}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold cursor-pointer"
              >
                {t('yes')}
              </button>
              <button
                type="button"
                onClick={() => pausePayment()}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#D93636] hover:bg-[#B82828] text-white font-bold cursor-pointer"
              >
                {t('no')}
              </button>
            </div>
          </section>
        )}

        {/* STEP 3B: NEW PAYEE WARNING */}
        {workflow === 'newPayeeWarning' && (
          <section className="rounded-3xl bg-[#FFF9EB] dark:bg-[#2C210C] border-2 border-[#F4B740] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-8 h-8 text-[#B57B00] dark:text-[#F4B740] shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-[#593D00] dark:text-[#FFE099]">
                  {t('payment_warning_new_payee')}
                </h2>
                <p className="text-base font-semibold text-[#7A5100] dark:text-[#FCD47E]">
                  {payee} · {t('payment_new_payee')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={startFourChecks}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold cursor-pointer"
              >
                {t('yes')}
              </button>
              <button
                type="button"
                onClick={() => pausePayment()}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#D93636] hover:bg-[#B82828] text-white font-bold cursor-pointer"
              >
                {t('no')}
              </button>
            </div>
          </section>
        )}

        {/* STEP 4: FOUR SAFETY CHECKS (Always visible during checks & summary) */}
        {['checkingPayee', 'checkingAmount', 'checkingSafeWord', 'checkingPressure', 'finalConfirmation', 'safetySummary'].includes(
          workflow
        ) && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[#171526] dark:text-white">
                {t('payment_checks_heading')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setChecks(INITIAL_CHECKS);
                  setWorkflow('collectingPayee');
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold text-[#4B1F91] dark:text-[#D9C8FF] bg-[#F5F1FC] dark:bg-[#2B204A] cursor-pointer"
              >
                {t('edit')} ({payee} · ₹{amountValue?.toLocaleString('en-IN')})
              </button>
            </div>

            <div className="space-y-4">
              {/* CHECK 1 */}
              <PaymentCheck
                stepNumber={1}
                title={t('payment_check1_title')}
                prompt={t('payment_check1_prompt')}
                status={checks.payeeCheck}
              >
                <CheckTextForm
                  placeholder={t('payment_payee_label')}
                  onSubmit={handleCheck1Answer}
                  submitLabel={t('confirm')}
                />
              </PaymentCheck>

              {/* CHECK 2 */}
              <PaymentCheck
                stepNumber={2}
                title={t('payment_check2_title')}
                prompt={t('payment_check2_prompt')}
                status={checks.amountCheck}
              >
                <CheckTextForm
                  placeholder={t('payment_amount_label')}
                  inputMode="numeric"
                  onSubmit={handleCheck2Answer}
                  submitLabel={t('confirm')}
                />
              </PaymentCheck>

              {/* CHECK 3: SAFE WORD (STRICT PRIVACY) */}
              <PaymentCheck
                stepNumber={3}
                title={t('payment_check3_title')}
                prompt={t('payment_check3_prompt')}
                status={checks.safeWordCheck}
              >
                <div className="space-y-3">
                  <AlertBanner tone="info" message={t('payment_check3_privacy_note')} />
                  <p className="text-sm font-medium text-[#68647B] dark:text-[#C4BED9]">
                    {t('payment_check3_demo_hint')}
                  </p>
                  <CheckTextForm
                    placeholder="••••••"
                    isSecret
                    onSubmit={handleCheck3Answer}
                    submitLabel={t('confirm')}
                  />
                </div>
              </PaymentCheck>

              {/* CHECK 4: PRESSURE & COERCION */}
              <PaymentCheck
                stepNumber={4}
                title={t('payment_check4_title')}
                prompt={t('payment_check4_prompt')}
                status={checks.pressureCheck}
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => handleCheck4Answer('no')}
                    className="flex-1 min-h-[52px] px-5 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white font-bold cursor-pointer"
                  >
                    {t('payment_check4_no_label')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheck4Answer('yes')}
                    className="flex-1 min-h-[52px] px-5 py-3 rounded-2xl bg-[#D93636] hover:bg-[#B82828] text-white font-bold cursor-pointer"
                  >
                    {t('payment_check4_yes_label')}
                  </button>
                </div>
              </PaymentCheck>
            </div>
          </section>
        )}

        {/* STEP 5: FINAL CONFIRMATION (if warnings were triggered) */}
        {workflow === 'finalConfirmation' && allChecksPassed && (
          <section className="rounded-3xl bg-[#FFF9EB] dark:bg-[#2C210C] border-2 border-[#F4B740] p-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#593D00] dark:text-[#FFE099]">
              {t('payment_final_confirm_prompt')}
            </h2>
            <ul className="space-y-1.5 text-base font-medium text-[#7A5100] dark:text-[#FCD47E]">
              {triggeredLargeAmount && <li>• {t('payment_warning_large_amount')}</li>}
              {triggeredNewPayee && <li>• {t('payment_warning_new_payee')}</li>}
            </ul>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={async () => {
                  setWorkflow('safetySummary');
                  await speakPrompt(t('payment_summary_spoken'));
                }}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white font-bold cursor-pointer"
              >
                {t('yes')}
              </button>
              <button
                type="button"
                onClick={() => pausePayment()}
                className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#D93636] hover:bg-[#B82828] text-white font-bold cursor-pointer"
              >
                {t('no')}
              </button>
            </div>
          </section>
        )}

        {/* STEP 6: PAYMENT SAFETY SUMMARY (Requires all 4 checks passed) */}
        {workflow === 'safetySummary' && allChecksPassed && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border-2 border-[#238653] p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-3 text-[#238653] dark:text-[#7CE0AC]">
              <ShieldCheck className="w-8 h-8 shrink-0" aria-hidden="true" />
              <h2 className="text-2xl font-bold">{t('payment_summary_heading')}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] p-4">
              <div>
                <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">{t('payment_payee_label')}</p>
                <p className="text-xl font-bold text-[#171526] dark:text-white">{payee}</p>
                <p className="text-xs font-semibold text-[#4B1F91] dark:text-[#D9C8FF]">
                  {isSavedPayee ? t('payment_saved_payee') : t('payment_new_payee')}
                </p>
              </div>
              <div>
                <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">{t('payment_amount_label')}</p>
                <p className="text-2xl font-extrabold text-[#171526] dark:text-white tabular-nums">
                  ₹{amountValue?.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <p className="text-base text-[#171526] dark:text-[#E2DDF5] font-medium">
              {t('payment_summary_spoken')}
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  addHistoryEntry({
                    category: 'payment',
                    title: `Payment to ${payee}`,
                    contactName: payee,
                    amount: amountValue ?? undefined,
                    status: 'Simulated',
                  });
                  setWorkflow('simulatedPayment');
                }}
                className="min-h-[54px] px-7 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white text-lg font-bold cursor-pointer"
              >
                {t('payment_continue_upi_btn')}
              </button>
              <button
                type="button"
                onClick={cancelPayment}
                className="min-h-[54px] px-6 py-3 rounded-2xl border border-[#4B1F91]/25 dark:border-white/25 text-[#171526] dark:text-white font-bold cursor-pointer"
              >
                {t('cancel')}
              </button>
            </div>
          </section>
        )}

        {/* STEP 7: SIMULATED PAYMENT SCREEN (Strictly guarded by allChecksPassed) */}
        {workflow === 'simulatedPayment' && allChecksPassed && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/20 dark:border-white/15 p-6 sm:p-8 shadow-sm space-y-5">
            <AlertBanner tone="info" message={t('payment_simulated_banner')} />

            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-[#171526] dark:text-white">
                {payee} — ₹{amountValue?.toLocaleString('en-IN')}
              </h2>
              <p className="text-base font-semibold text-[#4B1F91] dark:text-[#D9C8FF]">
                {t('status_Simulated')}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F5F1FC] dark:bg-[#231942] p-4 space-y-3">
              <button
                type="button"
                onClick={() => setShowHandoffPanel((v) => !v)}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#171229] border border-[#4B1F91]/25 text-[#4B1F91] dark:text-[#D9C8FF] font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>{t('payment_test_handoff_btn')}</span>
              </button>

              {showHandoffPanel && (
                <div className="space-y-3 pt-1">
                  <p className="text-sm text-[#171526] dark:text-[#E2DDF5]">{t('payment_handoff_explain')}</p>
                  <AlertBanner tone="warning" message={t('payment_do_not_enter_pin')} />
                  <a
                    href={upiHandoffHref}
                    className="inline-flex min-h-[46px] px-5 py-2.5 rounded-xl bg-[#4B1F91] text-white font-semibold items-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    <span>upi://pay?pa=pauzo-demo@invalid</span>
                  </a>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={goHome}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-5 h-5" aria-hidden="true" />
                <span>{t('home')}</span>
              </button>
              <button
                type="button"
                onClick={resetWorkflow}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
                <span>{t('payment_start_new')}</span>
              </button>
            </div>
          </section>
        )}

        {/* PAUSED / FAILURE STATE */}
        {workflow === 'paused' && (
          <section className="rounded-3xl bg-[#FEF2F2] dark:bg-[#2F1419] border-2 border-[#D93636] p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3 text-[#A81E1E] dark:text-[#FF9A9A]">
              <ShieldAlert className="w-9 h-9 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-2xl font-extrabold">{t('payment_paused_alert')}</h2>
                {stepError && <p className="text-base font-medium">{stepError}</p>}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigateTo('safety')}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#D93636] hover:bg-[#B82828] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                <span>{t('nav_safety')}</span>
              </button>
              <button
                type="button"
                onClick={resetWorkflow}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/25 text-[#171526] dark:text-white font-bold cursor-pointer"
              >
                {t('payment_start_new')}
              </button>
              <button
                type="button"
                onClick={goHome}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#4B1F91] text-white font-bold cursor-pointer"
              >
                {t('home')}
              </button>
            </div>
          </section>
        )}

        {/* CANCELLED STATE */}
        {workflow === 'cancelled' && (
          <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3 text-[#68647B] dark:text-[#C4BED9]">
              <XCircle className="w-7 h-7" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[#171526] dark:text-white">
                {t('status_Cancelled')} — {t('payment_paused_alert')}
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={resetWorkflow}
                className="min-h-[50px] px-6 py-3 rounded-2xl bg-[#4B1F91] text-white font-bold cursor-pointer"
              >
                {t('payment_start_new')}
              </button>
              <button
                type="button"
                onClick={goHome}
                className="min-h-[50px] px-6 py-3 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold cursor-pointer"
              >
                {t('home')}
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Confirmation Dialogs for Trusted Person & 1930 */}
      <ConfirmationDialog
        open={confirmDialog === 'trusted'}
        title={t('payment_trusted_person_btn')}
        message={t('payment_confirm_call_trusted', {
          name: settings.trustedPerson?.name || '',
        })}
        confirmLabel={t('mc_open_dialler')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDialog('none')}
        onConfirm={() => {
          const phone = settings.trustedPerson?.phone || '';
          setConfirmDialog('none');
          if (phone) window.location.href = `tel:${phone}`;
        }}
      />

      <ConfirmationDialog
        open={confirmDialog === '1930'}
        title={t('payment_helpline_btn')}
        message={t('payment_confirm_call_1930')}
        confirmLabel={t('mc_open_dialler')}
        cancelLabel={t('cancel')}
        tone="danger"
        onCancel={() => setConfirmDialog('none')}
        onConfirm={() => {
          setConfirmDialog('none');
          window.location.href = 'tel:1930';
        }}
      />

      <ConfirmationDialog
        open={confirmDialog === 'noTrusted'}
        title={t('payment_trusted_person_btn')}
        message={t('payment_no_trusted_set')}
        confirmLabel={t('nav_settings')}
        cancelLabel={t('close')}
        onCancel={() => setConfirmDialog('none')}
        onConfirm={() => {
          setConfirmDialog('none');
          navigateTo('settings');
        }}
      />
    </AppLayout>
  );
};

interface CheckTextFormProps {
  placeholder: string;
  inputMode?: 'text' | 'numeric';
  isSecret?: boolean;
  submitLabel: string;
  onSubmit: (val: string) => void;
}

const CheckTextForm: React.FC<CheckTextFormProps> = ({
  placeholder,
  inputMode = 'text',
  isSecret = false,
  submitLabel,
  onSubmit,
}) => {
  const [val, setVal] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!val.trim()) return;
        const current = val;
        setVal('');
        onSubmit(current);
      }}
      className="flex flex-col sm:flex-row gap-2.5"
    >
      <input
        type={isSecret ? 'password' : 'text'}
        inputMode={inputMode}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        autoComplete="off"
        placeholder={placeholder}
        className="flex-1 min-h-[48px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2.5 text-base text-[#171526] dark:text-white"
      />
      <button
        type="submit"
        disabled={!val.trim()}
        className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] disabled:opacity-40 text-white font-bold cursor-pointer inline-flex items-center justify-center gap-2"
      >
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
        <span>{submitLabel}</span>
      </button>
    </form>
  );
};
