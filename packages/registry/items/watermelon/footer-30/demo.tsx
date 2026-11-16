import { Footer30 } from '@reg/watermelon/footer-30/footer-30';

export default function Demo() {
  return (
    <Footer30
      heading={
        <>
          ¿Tienes un proyecto en mente?
          <br />
          Hablemos.
        </>
      }
      columns={[
        {
          title: 'Estudio',
          links: [
            { label: 'Proyectos', href: '#' },
            { label: 'Servicios', href: '#' },
            { label: 'Equipo', href: '#' },
          ],
        },
        {
          title: 'Contacto',
          links: [
            { label: 'hola@estudio.com', href: '#' },
            { label: '+34 600 123 456', href: '#' },
          ],
        },
        {
          title: 'Redes',
          links: [
            { label: 'Instagram', href: '#' },
            { label: 'LinkedIn', href: '#' },
            { label: 'Dribbble', href: '#' },
          ],
        },
      ]}
      bigText="ESTUDIO"
      copyright="© 2026 Estudio Norte"
      location="Madrid, España"
      time="10:42 CET"
      bottomLinks={[
        { label: 'Privacidad', href: '#' },
        { label: 'Términos', href: '#' },
        { label: 'Cookies', href: '#' },
      ]}
    />
  );
}
