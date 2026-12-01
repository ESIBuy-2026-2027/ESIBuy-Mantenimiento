import PropTypes from 'prop-types'
import { Button, MessageBar, MessageBarActions, MessageBarBody, Text, makeStyles, tokens } from '@fluentui/react-components'
import Pagination from '../../components/Pagination'
import RatingStars from '../catalog/RatingStars'
import { reviewPropType } from '../../utils/propTypes'

const REVIEWS_PER_PAGE = 5

const formatearFecha = (fecha) => new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date(fecha))

const useStyles = makeStyles({
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    margin: 0,
    padding: 0,
    listStyleType: 'none',
  },
  item: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingHorizontalL,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusXLarge,
  },
  // Quién y cuándo, en los extremos de la misma línea
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalM,
  },
  author: {
    color: tokens.colorNeutralForeground2,
    fontWeight: tokens.fontWeightSemibold,
  },
  comment: {
    whiteSpace: 'pre-line',
    overflowWrap: 'anywhere',
    color: tokens.colorNeutralForeground2,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  ownItem: {
    border: `1px solid ${tokens.colorBrandStroke1}`,
    backgroundColor: tokens.colorBrandBackground2,
    scrollMarginTop: tokens.spacingVerticalXXL,
  },
})

// Valoraciones de un producto (CLI-03): cada una muestra puntuación, autor, fecha y comentario opcional.
export default function ReviewList({
  reviews,
  failed,
  onRetry,
  myReviewId = null,
  page,
  onPageChange,
}) {
  const styles = useStyles()

  if (failed) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>No se han podido cargar las valoraciones. Inténtalo de nuevo.</MessageBarBody>
        <MessageBarActions>
          <Button onClick={onRetry}>Reintentar</Button>
        </MessageBarActions>
      </MessageBar>
    )
  }
  if (!reviews) return null
  if (reviews.length === 0) {
    return <Text className={styles.muted}>Todavía no hay valoraciones de este producto.</Text>
  }

  const totalPages = Math.ceil(reviews.length / REVIEWS_PER_PAGE)
  const visibleReviews = reviews.slice((page - 1) * REVIEWS_PER_PAGE, page * REVIEWS_PER_PAGE)

  return (
    <>
      <ul className={styles.list} aria-label="Valoraciones de los clientes">
        {visibleReviews.map((review) => (
          <li
            key={review.id}
            id={`valoracion-${review.id}`}
            className={myReviewId === review.id ? `${styles.item} ${styles.ownItem}` : styles.item}
          >
            <div className={styles.head}>
              <Text className={styles.author}>{review.nombreCliente}</Text>
              <Text size={200} className={styles.muted}>{formatearFecha(review.fechaCreacion)}</Text>
            </div>
            <RatingStars value={review.puntuacion} size={18} />
            {review.comentario && <Text className={styles.comment}>{review.comentario}</Text>}
          </li>
        ))}
      </ul>
      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={reviews.length}
        pageSize={REVIEWS_PER_PAGE}
        itemLabel="valoraciones"
        onPageChange={onPageChange}
      />
    </>
  )
}

ReviewList.propTypes = {
  reviews: PropTypes.arrayOf(reviewPropType),
  failed: PropTypes.bool.isRequired,
  onRetry: PropTypes.func.isRequired,
  myReviewId: PropTypes.string,
  page: PropTypes.number.isRequired,
  onPageChange: PropTypes.func.isRequired,
}
