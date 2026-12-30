import type React from 'react'

import { reloadPage } from '@/infrastructure/browser'
import { paths, useRouteFailure } from '@/infrastructure/router/navigation'
import { AppShell } from '@/presentation/app-shell'
import { Main } from '@/presentation/components/main'
import { Link } from '@/presentation/components/ui/link'
import { TextButton } from '@/presentation/components/ui/text-button'
import { DocumentTitle } from '@/presentation/head/document-title'
import { useTranslate } from '@/presentation/i18n/i18n-provider'

import './error-screen.sass'

/**
 * Sits outside react-aria's `RouterProvider`, so its link reloads the whole
 * document — which is also what clears a half-broken state.
 */
export const ErrorScreen: React.FC = () => {
  const translate = useTranslate()
  const failure = useRouteFailure()

  return (
    <AppShell>
      <Main className='error-screen'>
        <DocumentTitle>{`${translate('error.title')} — ${translate('app.name')}`}</DocumentTitle>
        <h1 className='error-title'>{translate('error.title')}</h1>
        <p className='error-note'>{translate('error.note')}</p>
        <p className='error-detail'>
          <code>{failure}</code>
        </p>
        <TextButton onPress={reloadPage}>
          {translate('error.reload')}
        </TextButton>
        <Link className='error-home' href={paths.root}>
          {translate('notFound.backHome')}
        </Link>
      </Main>
    </AppShell>
  )
}
