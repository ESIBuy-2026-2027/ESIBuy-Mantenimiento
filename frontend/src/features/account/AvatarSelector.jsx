import PropTypes from 'prop-types'
import { Avatar, makeStyles, mergeClasses, tokens, useId } from '@fluentui/react-components'
import { AnimalCat24Regular, AnimalDog24Regular, AnimalRabbit24Regular } from '@fluentui/react-icons'

const AVATARES = [
  { valor: 'avatar1', etiqueta: 'Avatar 1', icono: <AnimalCat24Regular />, color: 'marigold' },
  { valor: 'avatar2', etiqueta: 'Avatar 2', icono: <AnimalDog24Regular />, color: 'seafoam' },
  { valor: 'avatar3', etiqueta: 'Avatar 3', icono: <AnimalRabbit24Regular />, color: 'lavender' },
]

const useStyles = makeStyles({
  grupo: { border: 0, margin: 0, padding: 0, minWidth: 0 },
  leyenda: { padding: 0 },
  opciones: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalL },
  opcion: {
    position: 'relative',
    width: '88px', height: '88px', minWidth: '88px', minHeight: '88px',
    display: 'grid', placeItems: 'center', boxSizing: 'border-box',
    border: '2px solid transparent', borderRadius: '16px',
    backgroundColor: 'transparent', cursor: 'pointer',
    ':hover': { background: '#fff7f0', border: '1px solid #f6c6a7' },
    '&:has(input:focus-visible)': { outline: '2px solid #f05a0a', outlineOffset: '2px' },
  },
  seleccionada: {
    border: '1.5px solid #f05a0a', backgroundColor: '#fff5ed',
    ':hover': { border: '1.5px solid #f05a0a', backgroundColor: '#fff5ed' },
  },
  // El radio nativo queda encima de la tarjeta pero invisible: da la semántica, el teclado (flechas) y el clic.
  radio: { position: 'absolute', inset: 0, margin: 0, opacity: 0, cursor: 'pointer' },
})

export function UserAvatar({ value, name, size = 72 }) {
  const avatar = AVATARES.find(({ valor }) => valor === value)
  if (!avatar) return <Avatar name={name} size={size} aria-label="Sin imagen de perfil" />
  return <Avatar icon={avatar.icono} color={avatar.color} size={size} aria-label={avatar.etiqueta} />
}

// Elección única entre los avatares predefinidos: un grupo de radios (radiogroup) con el aspecto de tarjetas.
export default function AvatarSelector({ value, onChange }) {
  const styles = useStyles()
  const nombreGrupo = useId('avatar')

  return (
    <fieldset className={styles.grupo}>
      <legend className={styles.leyenda}>Selecciona tu avatar</legend>

      <div className={styles.opciones} role="radiogroup" aria-label="Selecciona tu avatar">
        {AVATARES.map(({ valor, etiqueta, icono, color }) => (
          <label key={valor} className={mergeClasses(styles.opcion, value === valor && styles.seleccionada)}>
            <input
              type="radio"
              className={styles.radio}
              name={nombreGrupo}
              value={valor}
              aria-label={etiqueta}
              checked={value === valor}
              onChange={(event) => onChange(event, { value: valor })}
            />
            <Avatar icon={icono} color={color} size={64} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

UserAvatar.propTypes = {
  value: PropTypes.string,
  name: PropTypes.string.isRequired,
  size: PropTypes.number,
}

AvatarSelector.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
}
