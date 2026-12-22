'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Pencil, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export interface AddConditionDialogProps {
  isOpen: boolean;
  initialCondition?: {
    id: string;
    title: string;
    description: string;
    stage: 'before_move_in' | 'during_tenancy';
    required: boolean;
  } | null;
  onClose: () => void;
  onAdd: (condition: {
    title: string;
    description: string;
    stage: 'before_move_in' | 'during_tenancy';
    required: boolean;
  }) => void;
}

/**
 * AddConditionDialog Component
 * Modern modal dialog replacing native JS prompt() to add or edit tenancy conditions.
 */
export function AddConditionDialog({
  isOpen,
  initialCondition,
  onClose,
  onAdd,
}: AddConditionDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stage, setStage] = useState<'before_move_in' | 'during_tenancy'>('during_tenancy');
  const [required, setRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialCondition) {
      setTitle(initialCondition.title);
      setDescription(initialCondition.description);
      setStage(initialCondition.stage);
      setRequired(initialCondition.required);
    } else {
      setTitle('');
      setDescription('');
      setStage('during_tenancy');
      setRequired(false);
    }
  }, [isOpen, initialCondition]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Condition title is required.');
      return;
    }
    setError(null);
    onAdd({
      title: title.trim(),
      description: description.trim(),
      stage,
      required,
    });
    // Reset form
    setTitle('');
    setDescription('');
    setStage('during_tenancy');
    setRequired(false);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg bg-white rounded-[32px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[#efeadd] mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] flex items-center justify-center">
                {initialCondition ? (
                  <Pencil className="w-4 h-4" />
                ) : (
                  <Plus className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-[#14231f]">
                  {initialCondition ? 'Edit condition' : 'Add a condition'}
                </h3>
                <p className="text-xs text-[#52625c]">
                  {initialCondition
                    ? 'Update the rule or handover requirement'
                    : 'Specify a custom rule or handover requirement'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#52625c] hover:bg-[#efeadd] border-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Stage Selector */}
            <div>
              <label className="block text-xs font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
                Tenancy Stage
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStage('before_move_in')}
                  className={`flex-1 py-2.5 px-3 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    stage === 'before_move_in'
                      ? 'bg-[#0e6b57] text-white border-[#0e6b57]'
                      : 'bg-[#f6f3ec] text-[#14231f] border-[#efeadd] hover:border-[#0e6b57]/40'
                  }`}
                >
                  Before move-in
                </button>
                <button
                  type="button"
                  onClick={() => setStage('during_tenancy')}
                  className={`flex-1 py-2.5 px-3 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    stage === 'during_tenancy'
                      ? 'bg-[#0e6b57] text-white border-[#0e6b57]'
                      : 'bg-[#f6f3ec] text-[#14231f] border-[#efeadd] hover:border-[#0e6b57]/40'
                  }`}
                >
                  During the tenancy
                </button>
              </div>
            </div>

            {/* Title */}
            <div>
              <label
                htmlFor="cond-title"
                className="block text-xs font-semibold text-[#3b4a45] mb-1.5"
              >
                Condition Title *
              </label>
              <Input
                id="cond-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Living room wall paint finish"
                className="text-sm"
              />
              {error && (
                <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{error}</span>
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="cond-desc"
                className="block text-xs font-semibold text-[#3b4a45] mb-1.5"
              >
                Description & Terms
              </label>
              <Textarea
                id="cond-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Landlord agrees to repaint living room walls in off-white plastic paint prior to key handover."
                className="text-sm rounded-[14px]"
              />
            </div>

            {/* Required Checkbox */}
            <div className="pt-1">
              <label className="flex items-center gap-2.5 text-xs text-[#14231f] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={required}
                  onChange={(e) => setRequired(e.target.checked)}
                  className="w-4 h-4 accent-[#0e6b57] rounded cursor-pointer"
                />
                <span className="font-medium">
                  Mark as required (mandatory before key handover or settlement)
                </span>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#efeadd]">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="default"
                className="rounded-full px-6 py-2.5 text-xs font-semibold bg-[#0e6b57] hover:bg-[#0b5a49]"
              >
                {initialCondition ? 'Save Changes' : 'Add Condition'}
              </Button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default AddConditionDialog;
