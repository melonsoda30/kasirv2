import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { PageLayout } from '@/components/page-layout'
import { Button } from '@/components/ui/button'
import { SkeletonGroup, SkeletonRows } from '@/components/ui/skeleton'
import { UserDetailPage } from '@/features/users/user-detail-page'
import { useUsers } from '@/features/users/users-api'

export const Route = createFileRoute('/users_/$userId')({ component: DetailPage })

function DetailPage() {
  const { t } = useTranslation()
  const { userId } = Route.useParams()
  const users = useUsers()
  const user = users.data?.find((item) => item.user_id === userId)
  if (users.isPending) return (
    <PageLayout title={t('users.detail.title')} prevLink="/users">
      <SkeletonGroup label={t('users.loading')} className="space-y-4">
        <SkeletonRows rows={1} media="avatar" />
        <SkeletonRows />
      </SkeletonGroup>
    </PageLayout>
  )
  if (users.isError) return (
    <PageLayout title={t('users.detail.title')} prevLink="/users">
      <p role="alert">{t('users.loadError')}</p>
      <Button type="button" variant="outline" loading={users.isFetching} onClick={() => void users.refetch()}>{t('common.retry')}</Button>
    </PageLayout>
  )
  if (!user) return <PageLayout title={t('users.notFoundTitle')} prevLink="/users"><Button asChild variant="outline"><Link to="/users">{t('users.backToList')}</Link></Button></PageLayout>
  return <UserDetailPage key={user.user_id} user={user} />
}
