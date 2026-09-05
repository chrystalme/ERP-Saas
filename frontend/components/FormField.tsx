"use client";

import React from "react";

interface Option {
  value: string | number;
  label: string;
}

interface FormFieldProps {
  label: string;
  name: string;
  type?: "text" | "number" | "date" | "email" | "password" | "select" | "textarea";
  value: any;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  error?: string;
  required?: boolean;
  options?: Option[];
  placeholder?: string;
  rows?: number;
  step?: string;
  disabled?: boolean;
}

export function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
  required = false,
  options = [],
  placeholder,
  rows = 3,
  step,
  disabled = false,
}: FormFieldProps) {
  return (
    <div className="form-field">
      <label htmlFor={name} className="field-label">
        {label}
        {required && <span className="required-star">*</span>}
      </label>

      {type === "select" ? (
        <select
          id={name}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          disabled={disabled}
          className={`input-element ${error ? "has-error" : ""}`}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          id={name}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          rows={rows}
          placeholder={placeholder}
          disabled={disabled}
          className={`input-element ${error ? "has-error" : ""}`}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          step={step}
          disabled={disabled}
          className={`input-element ${error ? "has-error" : ""}`}
        />
      )}

      {error && <span className="error-message">{error}</span>}

      <style jsx>{`
        .form-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 16px;
        }

        .field-label {
          font-size: 13px;
          font-weight: 500;
          color: #374151;
        }

        .required-star {
          color: #ef4444;
          margin-left: 4px;
        }

        .input-element {
          padding: 8px 12px;
          font-size: 14px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: #ffffff;
          color: #111827;
          transition: all 0.15s;
          outline: none;
          width: 100%;
          box-sizing: border-box;
        }

        .input-element:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .input-element.has-error {
          border-color: #ef4444;
        }

        .input-element:disabled {
          background: #f3f4f6;
          color: #9ca3af;
          cursor: not-allowed;
        }

        .error-message {
          font-size: 12px;
          color: #ef4444;
        }
      `}</style>
    </div>
  );
}
