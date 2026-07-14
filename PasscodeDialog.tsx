import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, ShieldAlert, KeyRound, Delete, X } from 'lucide-react';

interface PasscodeDialogProps {
  onSuccess: () => void;
  onClose: () => void;
}

export default function PasscodeDialog({ onSuccess, onClose }: PasscodeDialogProps) {
  const [passcode, setPasscode] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto focus input on mount
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleSubmit = (code: string) => {
    const cleanCode = code.trim().toLowerCase();
    if (cleanCode === 'ajay2221' || cleanCode === '22212221') {
      onSuccess();
    } else {
      setError('Incorrect Passcode');
      setIsShaking(true);
      setPasscode('');
      if (inputRef.current) {
        inputRef.current.value = '';
        inputRef.current.focus();
      }
      setTimeout(() => {
        setIsShaking(false);
      }, 500);
    }
  };

  const handleKeyPress = (num: string) => {
    setError(null);
    if (passcode.length < 8) {
      const nextCode = passcode + num;
      setPasscode(nextCode);
      if (inputRef.current) {
        inputRef.current.value = nextCode;
      }
      if (nextCode.length === 8) {
        handleSubmit(nextCode);
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    const nextCode = passcode.slice(0, -1);
    setPasscode(nextCode);
    if (inputRef.current) {
      inputRef.current.value = nextCode;
    }
  };

  const handleClear = () => {
    setError(null);
    setPasscode('');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const value = e.target.value.toLowerCase().slice(0, 8);
    setPasscode(value);
    if (value.length === 8) {
      handleSubmit(value);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit(passcode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: "spring", duration: 0.5 }}
        className="relative w-full max-w-md overflow-hidden bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl text-stone-100"
      >
        {/* Decorative Golden Ambient Accent */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close button */}
        <button
          onClick={onClose}
          id="btn-close-passcode"
          className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-200 hover:bg-stone-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-6 pt-10 pb-8 flex flex-col items-center">
          {/* Lock Icon Emblem */}
          <div className="p-4 bg-amber-500/10 rounded-full border border-amber-500/30 mb-4">
            <Lock className="w-8 h-8 text-amber-500" />
          </div>

          <h2 className="text-2xl font-serif font-semibold tracking-wide text-amber-100">
            Administrative Portal
          </h2>
          <p className="text-sm text-stone-400 mt-1 mb-6 text-center px-4">
            Enter security passcode to access owner dashboard and reports.
          </p>

          <form onSubmit={handleFormSubmit} className="w-full flex flex-col items-center">
            {/* Hidden input for keyboard support */}
            <input
              ref={inputRef}
              type="text"
              value={passcode}
              onChange={handleInputChange}
              className="absolute opacity-0 pointer-events-none w-0 h-0"
              maxLength={8}
              autoComplete="off"
              autoFocus
            />

            {/* Password Dots / Entry Field */}
            <motion.div
              onClick={() => inputRef.current?.focus()}
              animate={isShaking ? { x: [-10, 10, -10, 10, -5, 5, 0] } : {}}
              transition={{ duration: 0.4 }}
              className={`flex justify-center items-center gap-3 mb-4 p-4 rounded-2xl bg-stone-950/80 w-full max-w-xs border cursor-pointer select-none ${
                error ? 'border-red-500' : 'border-stone-800'
              }`}
              title="Click to use keyboard"
            >
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className={`w-3.5 h-3.5 rounded-full border transition-all duration-200 ${
                    index < passcode.length
                      ? 'bg-amber-500 border-amber-500 scale-110 shadow-lg shadow-amber-500/20'
                      : 'border-stone-600 bg-transparent'
                  }`}
                />
              ))}
            </motion.div>

            {/* Error message */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-1.5 text-red-400 text-sm mb-6"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Tactile Keypad */}
            <div className="grid grid-cols-3 gap-3 w-full max-w-xs mb-6">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button
                  key={num}
                  type="button"
                  id={`keypad-${num}`}
                  onClick={() => handleKeyPress(num)}
                  className="h-14 rounded-2xl bg-stone-800/60 hover:bg-stone-800 active:bg-amber-500 active:text-stone-950 text-xl font-mono text-stone-200 border border-stone-800/40 hover:border-amber-500/20 transition-all flex items-center justify-center shadow-sm select-none"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                id="keypad-clear"
                onClick={handleClear}
                className="h-14 rounded-2xl bg-stone-900 hover:bg-stone-800 text-stone-400 text-xs font-semibold tracking-wide border border-stone-800/40 transition flex items-center justify-center uppercase select-none"
              >
                Clear
              </button>
              <button
                type="button"
                id="keypad-0"
                onClick={() => handleKeyPress('0')}
                className="h-14 rounded-2xl bg-stone-800/60 hover:bg-stone-800 active:bg-amber-500 active:text-stone-950 text-xl font-mono text-stone-200 border border-stone-800/40 hover:border-amber-500/20 transition flex items-center justify-center shadow-sm select-none"
              >
                0
              </button>
              <button
                type="button"
                id="keypad-backspace"
                onClick={handleBackspace}
                className="h-14 rounded-2xl bg-stone-900 hover:bg-stone-800 active:bg-stone-700 text-stone-400 border border-stone-800/40 transition flex items-center justify-center select-none"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            {/* Explicit Submit for keyboards or standard submit */}
            <button
              type="submit"
              id="btn-passcode-submit"
              disabled={passcode.length === 0}
              className="w-full max-w-xs h-12 bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-stone-950 font-semibold rounded-2xl shadow-lg hover:shadow-amber-500/20 disabled:opacity-50 disabled:pointer-events-none transition flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              Verify Passcode
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
