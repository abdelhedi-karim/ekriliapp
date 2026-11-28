import Layout from '../components/layout';
import { Link } from 'react-router-dom';
import { useTranslation } from '../i18n/LanguageProvider';

export default function NotFoundPage() {
    const { t } = useTranslation();
    return (
        <Layout>
            <div className="not-found">
                <h1>{t('notFound.title')}</h1>
                <p>{t('notFound.message')}</p>
                <Link to={`/`}>{t('notFound.back')}</Link>
            </div>
        </Layout>
    )
}