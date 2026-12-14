import { useContent } from '../../../content/ContentProvider';
import { Afterparty } from '../voice/Afterparty';
import { Eyebrow, Section, Title } from './Section';

/** The optional voice note, after the certificate. */
export function AfterpartySection() {
    const { afterparty } = useContent();

    return (
        <Section id="afterparty" layout="flow" className="max-lg:pt-[42svh]">
            <div className="max-w-2xl">
                <Eyebrow>{afterparty.eyebrow}</Eyebrow>
                <Title id="afterparty-title">{afterparty.title}</Title>
                <Afterparty />
            </div>
        </Section>
    );
}
