import { useState, useCallback, useRef } from 'react';

export interface ValidationRule<T> {
  validate: (value: T, context?: Record<string, unknown>) => string | null;
  message: string;
}

export interface FormState<T> {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  isSubmitting: boolean;
  isValid: boolean;
}

export interface UseFormOptions<T> {
  initialValues: T;
  validationRules?: Partial<Record<keyof T, Array<ValidationRule<T[keyof T]>>>>;
  asyncValidation?: (field: keyof T, value: T[keyof T]) => Promise<string | null>;
  debounceMs?: number;
  onValidSubmit?: (values: T) => void | Promise<void>;
}

export function useForm<T extends Record<string, unknown>>({
  initialValues,
  validationRules,
  asyncValidation,
  debounceMs = 300,
  onValidSubmit,
}: UseFormOptions<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const debounceRef = useRef<Record<string, NodeJS.Timeout>>({});

  const validateField = useCallback(
    (field: keyof T, value: T[keyof T], context?: Record<string, unknown>): string | null => {
      const rules = validationRules?.[field];
      if (!rules) return null;

      for (const rule of rules) {
        const result = rule.validate(value, context);
        if (result !== null) {
          return result;
        }
      }
      return null;
    },
    [validationRules],
  );

  const runAsyncValidation = useCallback(
    async (field: keyof T, value: T[keyof T]): Promise<string | null> => {
      if (!asyncValidation) return null;
      try {
        return await asyncValidation(field, value);
      } catch {
        return 'Validation failed. Please try again.';
      }
    },
    [asyncValidation],
  );

  const handleChange = useCallback(
    (field: keyof T, value: T[keyof T]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      setTouched((prev) => ({ ...prev, [field]: true }));

      const inlineError = validateField(field, value, values as Record<string, unknown>);
      setErrors((prev) => ({ ...prev, [field]: inlineError }));

      if (asyncValidation && !inlineError) {
        if (debounceRef.current[field]) {
          clearTimeout(debounceRef.current[field]);
        }

        debounceRef.current[field] = setTimeout(async () => {
          const asyncError = await runAsyncValidation(field, value);
          setErrors((prev) => ({ ...prev, [field]: asyncError }));
        }, debounceMs);
      }
    },
    [validateField, asyncValidation, runAsyncValidation, debounceMs, values],
  );

  const handleBlur = useCallback(
    (field: keyof T) => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      const error = validateField(field, values[field], values as Record<string, unknown>);
      setErrors((prev) => ({ ...prev, [field]: error }));
    },
    [validateField, values],
  );

  const validateAll = useCallback((): boolean => {
    const newErrors: Partial<Record<keyof T, string>> = {};
    let isValid = true;

    const fields = Object.keys(values) as Array<keyof T>;
    for (const field of fields) {
      const error = validateField(field, values[field], values as Record<string, unknown>);
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    }

    setErrors(newErrors);
    setTouched(
      fields.reduce(
        (acc, field) => {
          acc[field] = true;
          return acc;
        },
        {} as Partial<Record<keyof T, boolean>>,
      ),
    );

    return isValid;
  }, [validateField, values]);

  const handleSubmit = useCallback(async () => {
    if (!validateAll()) return;

    setIsSubmitting(true);
    try {
      await onValidSubmit?.(values);
    } finally {
      setIsSubmitting(false);
    }
  }, [validateAll, onValidSubmit, values]);

  const resetForm = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  const isValid = Object.keys(errors).length === 0;

  return {
    values,
    errors,
    touched,
    isSubmitting,
    isValid,
    handleChange,
    handleBlur,
    handleSubmit,
    validateAll,
    resetForm,
    setValues,
  };
}

export const requiredRule = (message: string) => ({
  validate: (value: unknown) => {
    if (value === null || value === undefined || value === '') return message;
    if (Array.isArray(value) && value.length === 0) return message;
    return null;
  },
  message,
});

export const minLengthRule = (min: number, message: string) => ({
  validate: (value: string) => {
    if (typeof value !== 'string') return null;
    if (value.length < min) return message;
    return null;
  },
  message,
});

export const maxLengthRule = (max: number, message: string) => ({
  validate: (value: string) => {
    if (typeof value !== 'string') return null;
    if (value.length > max) return message;
    return null;
  },
  message,
});

export const emailRule = (message: string) => ({
  validate: (value: string) => {
    if (typeof value !== 'string') return null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return message;
    return null;
  },
  message,
});

export const patternRule = (pattern: RegExp, message: string) => ({
  validate: (value: string) => {
    if (typeof value !== 'string') return null;
    if (!pattern.test(value)) return message;
    return null;
  },
  message,
});
