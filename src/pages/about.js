import Layout from '../components/layout';
import Collapse from '../components/collapse';
import { useTranslation } from '../i18n/LanguageProvider';

export default function About() {
    const imgAPropos = "https://res.cloudinary.com/dqmhtibfm/image/upload/v1698763782/8-tips-for-renting-out-a-house-for-the-first-time-min_nxvjex.jpg";
    const { t } = useTranslation();

    return (
        <Layout>
            <div className="about">
                <img style={{height:"500px"}} src={imgAPropos} alt={t('about.bannerAlt')} width={1200} height={223}/>
                <div className="collapse-about">
                    <Collapse title={t('about.fiabilite')}>
                        <p>{t('about.fiabilite_text')}</p>
                    </Collapse>
                    <Collapse title={t('about.respect')}>
                        <p>{t('about.respect_text')}</p>
                    </Collapse>
                    <Collapse title={t('about.service')}>
                        <p>{t('about.service_text')}</p>
                    </Collapse>
                    <Collapse title={t('about.securite')}>
                        <p>{t('about.securite_text')}</p>
                    </Collapse>
                </div>
            </div>
        </Layout>
    )
}