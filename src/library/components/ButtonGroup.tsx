import React from 'react';

interface ButtonItem {
  label?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  value?: string;
}

interface ButtonGroupProps {
  items: ButtonItem[];
  variant?: 'default' | 'toolbar';
  orientation?: 'horizontal' | 'vertical' | 'responsive';
  className?: string;
}

export const ButtonGroup: React.FC<ButtonGroupProps> = ({
  items,
  variant = 'default',
  orientation = 'horizontal',
  className = '',
}) => {
  const getContainerClasses = () => {
    const baseClasses = variant === 'toolbar' 
      ? 'flex align-middle gap-x-0.5 p-2'
      : 'shadow-2xs';

    if (variant === 'toolbar') {
      return `${baseClasses} ${className}`;
    }

    switch (orientation) {
      case 'vertical':
        return `flex flex-col rounded-lg ${baseClasses} ${className}`;
      case 'responsive':
        return `flex flex-col sm:inline-flex sm:flex-row rounded-lg ${baseClasses} ${className}`;
      default:
        return `inline-flex rounded-lg ${baseClasses} ${className}`;
    }
  };

  const getButtonClasses = (index: number, isLast: boolean) => {
    const baseClasses = 'inline-flex items-center gap-x-2 text-sm font-medium focus:z-10 disabled:opacity-50 disabled:pointer-events-none';

    if (variant === 'toolbar') {
      return `${baseClasses} size-8 justify-center font-semibold rounded-full border border-transparent text-[hsl(var(--color-foreground))] hover:bg-[hsl(var(--color-secondary))] focus:outline-none focus:bg-[hsl(var(--color-secondary))]`;
    }

    const standardClasses = 'py-3 px-4 border border-[hsl(var(--color-input))] bg-[hsl(var(--color-background))] text-[hsl(var(--color-foreground))] shadow-sm hover:bg-[hsl(var(--color-muted))] focus:outline-none focus:bg-[hsl(var(--color-muted))]';

    switch (orientation) {
      case 'vertical':
        if (index === 0) {
          return `${baseClasses} ${standardClasses} rounded-t-md`;
        } else if (isLast) {
          return `${baseClasses} ${standardClasses} -mt-px rounded-b-md`;
        } else {
          return `${baseClasses} ${standardClasses} -mt-px`;
        }
      case 'responsive':
        return `${baseClasses} ${standardClasses} -mt-px -ms-px first:rounded-t-md last:rounded-b-md sm:first:rounded-s-md sm:mt-0 sm:first:ms-0 sm:first:rounded-se-none sm:last:rounded-es-none sm:last:rounded-e-md`;
      default:
        return `${baseClasses} ${standardClasses} -ms-px first:rounded-s-lg first:ms-0 last:rounded-e-lg`;
    }
  };

  return (
    <div className={getContainerClasses()}>
      {items.map((item, index) => (
        <button
          key={index}
          type="button"
          className={`${getButtonClasses(index, index === items.length - 1)} ${item.className || ''}`}
          onClick={item.onClick}
          disabled={item.disabled}
          value={item.value}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
};

export default ButtonGroup;