import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { Button, Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components'
import { Checkmark24Regular, Cart24Regular } from '@fluentui/react-icons'
import { useCart } from './useCart'

// Cuánto tiempo se enseña «Añadido» antes de volver a «Añadir al carrito».
const CONFIRMACION_MS = 2000

const useStyles = makeStyles({
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
  },
  fullWidth: {
    width: '100%',
  },
  mobileButton: {
    '@media (max-width: 600px)': {
      width: '100%',
      minWidth: 0,
      minHeight: '44px',
      height: '44px',
      padding: 0,
    },
  },
  mobileLabel: {
    '@media (max-width: 600px)': {
      position: 'absolute',
      width: '1px',
      height: '1px',
      padding: 0,
      margin: '-1px',
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      whiteSpace: 'nowrap',
      border: 0,
    },
  },
})

// Botón para añadir un producto al carrito (HU9): muestra que está añadiendo, confirma con «Añadido» y avisa si el
// servidor lo rechaza (sin existencias suficientes u otro fallo). Un producto agotado o no disponible no se puede añadir.
export default function AddToCartButton({ product, quantity = 1, appearance = 'primary', size = 'medium', fullWidth = false }) {
  const styles = useStyles()
  const { add } = useCart()
  const [phase, setPhase] = useState('idle')
  const [error, setError] = useState('')
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  const buttonLabel = {
    adding: 'Añadiendo…',
    added: 'Añadido',
    idle: 'Añadir al carrito',
  }[phase]

  if (!product.disponible || product.stock <= 0) {
    return (
      <Button disabled appearance="outline" size={size} className={fullWidth ? styles.fullWidth : undefined}>
        {!product.disponible ? 'No disponible' : 'Agotado'}
      </Button>
    )
  }

  const handleClick = async () => {
    setError('')
    setPhase('adding')
    try {
      await add(product.id, quantity)
      setPhase('added')
      timer.current = setTimeout(() => setPhase('idle'), CONFIRMACION_MS)
    } catch (failure) {
      setPhase('idle')
      setError(
        failure?.code === 'INSUFFICIENT_STOCK'
          ? 'No hay existencias suficientes.'
          : 'No se ha podido añadir al carrito.',
      )
    }
  }

  return (
    <div className={styles.wrapper}>
      <Button
        appearance={appearance}
        size={size}
        className={mergeClasses(fullWidth && styles.fullWidth, styles.mobileButton)}
        icon={phase === 'added' ? <Checkmark24Regular /> : <Cart24Regular />}
        aria-label={buttonLabel}
        title={buttonLabel}
        disabled={phase === 'adding'}
        onClick={handleClick}
      >
        <span className={styles.mobileLabel}>{buttonLabel}</span>
      </Button>
      {error && (
        <Text role="alert" size={200} className={styles.error}>
          {error}
        </Text>
      )}
    </div>
  )
}

AddToCartButton.propTypes = {
  product: PropTypes.shape({
    id: PropTypes.string.isRequired,
    stock: PropTypes.number.isRequired,
    disponible: PropTypes.bool.isRequired,
  }).isRequired,
  quantity: PropTypes.number,
  appearance: PropTypes.string,
  size: PropTypes.string,
  fullWidth: PropTypes.bool,
}
