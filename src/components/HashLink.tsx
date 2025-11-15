import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { Link, LinkProps, useInRouterContext, useNavigate } from 'react-router-dom';
import { scrollToHash } from '@/lib/useHashNavigation';

interface HashLinkProps extends Omit<LinkProps, 'to'> {
  to: string;
  offset?: number;
  smooth?: boolean;
}

/**
 * Enhanced Link component that properly handles hash navigation
 * Fixes issues with React Router hash links not scrolling properly
 * 
 * Usage:
 * <HashLink to="#section-id">Jump to section</HashLink>
 * <HashLink to="/page#section">Go to page section</HashLink>
 * <HashLink to="#top" offset={100}>Jump with custom offset</HashLink>
 */
export function HashLink({ to, offset = 80, smooth = true, onClick, ...props }: HashLinkProps) {
  const inRouter = useInRouterContext();

  if (inRouter) {
    return (
      <HashLinkWithRouter
        to={to}
        offset={offset}
        smooth={smooth}
        onClick={onClick}
        {...props}
      />
    );
  }

  return (
    <HashLinkStandalone
      to={to}
      offset={offset}
      smooth={smooth}
      onClick={onClick}
      {...props}
    />
  );
}

type InternalHashLinkProps = HashLinkProps & {
  offset: number;
  smooth: boolean;
};

const createClickHandler = ({
  to,
  offset,
  smooth,
  onClick,
  onNavigate,
}: {
  to: string;
  offset: number;
  smooth: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onNavigate?: (path: string) => void;
}) => {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }

    if (to.startsWith('#')) {
      event.preventDefault();
      window.history.pushState(null, '', to);
      scrollToHash(to, {
        offset,
        behavior: smooth ? 'smooth' : 'auto',
        delay: 0,
      });
      return;
    }

    if (to.includes('#')) {
      if (!onNavigate) {
        // Fall back to default navigation when router context is not available
        return;
      }

      event.preventDefault();
      const [path, hash] = to.split('#');
      onNavigate(path);
      setTimeout(() => {
        window.history.pushState(null, '', to);
        scrollToHash(`#${hash}`, {
          offset,
          behavior: smooth ? 'smooth' : 'auto',
          delay: 150,
        });
      }, 150);
    }
  };
};

function HashLinkWithRouter({ to, offset, smooth, onClick, ...props }: InternalHashLinkProps) {
  const navigate = useNavigate();
  const handleClick = createClickHandler({
    to,
    offset,
    smooth,
    onClick,
    onNavigate: navigate,
  });

  return <Link to={to} onClick={handleClick} {...props} />;
}

function HashLinkStandalone({ to, offset, smooth, onClick, ...rest }: InternalHashLinkProps) {
  const {
    reloadDocument: _reloadDocument,
    replace: _replace,
    state: _state,
    preventScrollReset: _preventScrollReset,
    relative: _relative,
    viewTransition: _viewTransition,
    unstable_viewTransition: _unstableViewTransition,
    ...anchorProps
  } = rest as Record<string, unknown>;

  const handleClick = createClickHandler({
    to,
    offset,
    smooth,
    onClick,
  });

  return (
    <a
      href={to}
      onClick={handleClick}
      {...(anchorProps as AnchorHTMLAttributes<HTMLAnchorElement>)}
    />
  );
}
