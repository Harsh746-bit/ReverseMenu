import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-[#18181B]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(
            "w-full h-11 rounded-xl border bg-white px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A]",
            "transition-colors focus:outline-none focus:ring-2 focus:ring-[#FC8019]/25 focus:border-[#FC8019]",
            "disabled:bg-zinc-100 disabled:cursor-not-allowed",
            error ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20" : "border-[#E5E7EB]",
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs font-medium text-[#DC2626]" role="alert">
            {error}
          </p>
        ) : (
          helperText && <p className="text-xs text-[#71717A]">{helperText}</p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, "type">>(
  ({ label, error, helperText, className, id, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-[#18181B]">
            {label}
          </label>
        )}
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={visible ? "text" : "password"}
            aria-invalid={Boolean(error)}
            className={cn(
              "w-full h-11 rounded-xl border bg-white pl-3.5 pr-11 text-sm text-[#18181B] placeholder:text-[#71717A]",
              "transition-colors focus:outline-none focus:ring-2 focus:ring-[#FC8019]/25 focus:border-[#FC8019]",
              "disabled:bg-zinc-100 disabled:cursor-not-allowed",
              error ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20" : "border-[#E5E7EB]",
              className
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#71717A] hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FC8019]"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {error ? (
          <p className="text-xs font-medium text-[#DC2626]" role="alert">
            {error}
          </p>
        ) : (
          helperText && <p className="text-xs text-[#71717A]">{helperText}</p>
        )}
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className, id, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-[#18181B]">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error)}
          className={cn(
            "w-full h-11 rounded-xl border bg-white px-3.5 text-sm text-[#18181B]",
            "focus:outline-none focus:ring-2 focus:ring-[#FC8019]/25 focus:border-[#FC8019]",
            error ? "border-[#DC2626]" : "border-[#E5E7EB]",
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, className, id, ...props }, ref) => {
    const generatedId = useId();
    const checkboxId = id || generatedId;
    return (
      <label htmlFor={checkboxId} className="inline-flex items-center gap-2.5 cursor-pointer select-none">
        <input
          ref={ref}
          id={checkboxId}
          type="checkbox"
          className={cn(
            "h-4 w-4 rounded border-[#E5E7EB] text-[#FC8019] focus:ring-[#FC8019]",
            className
          )}
          {...props}
        />
        <span className="text-sm text-[#18181B]">{label}</span>
      </label>
    );
  }
);
Checkbox.displayName = "Checkbox";

export interface RadioGroupProps {
  name: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
}

export function RadioGroup({ name, label, value, onChange, options }: RadioGroupProps) {
  return (
    <fieldset className="space-y-2">
      {label && <legend className="text-sm font-medium text-[#18181B]">{label}</legend>}
      <div className="flex flex-wrap gap-3">
        {options.map((opt) => (
          <label
            key={opt.value}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm cursor-pointer transition-colors",
              value === opt.value
                ? "border-[#FC8019] bg-[#FFF3E8] text-[#18181B] font-medium"
                : "border-[#E5E7EB] bg-white text-[#71717A]"
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={(e) => onChange(e.target.value)}
              className="accent-[#FC8019]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className, id, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className="block text-sm font-medium text-[#18181B]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={Boolean(error)}
          className={cn(
            "w-full min-h-[96px] rounded-xl border bg-white p-3.5 text-sm text-[#18181B] placeholder:text-[#71717A]",
            "focus:outline-none focus:ring-2 focus:ring-[#FC8019]/25 focus:border-[#FC8019]",
            error ? "border-[#DC2626]" : "border-[#E5E7EB]",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
