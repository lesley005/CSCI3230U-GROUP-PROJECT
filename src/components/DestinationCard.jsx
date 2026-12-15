import { Link } from "react-router-dom";

// AI-assisted - see AI-USAGE.md #8
function DestinationCard({ destination, onRemove, onPrefetch }) {
  const { id, name, country, image, imageCredit } = destination;

  // start loading the details as soon as the user points at or tabs to the link
  const prefetch = () => onPrefetch?.(destination);

  return (
    <article className="destination">
      <div className="destination_link">
        <span className="destination_label">
          {name}{country && `, ${country}`}
        </span>
        {image && (
          <img
            className="destination_background"
            src={image}
            alt={`Picture of ${name}${country ? `, ${country}` : ""}`}
          />
        )}
      </div>

      {imageCredit && (
        <span className="image_credit">
          <a href={imageCredit.authorUrl}>{imageCredit.author}</a>,{" "}
          <a href={imageCredit.licenseUrl}>{imageCredit.license}</a>
        </span>
      )}

      <div className="wishlist-card-actions">
        <Link
          className="wishlist-details-link"
          to={`/destinations/${encodeURIComponent(id)}`}
          state={{ destination }}
          onMouseEnter={prefetch}
          onFocus={prefetch}
        >
          View Details
        </Link>
        <button
          className="wishlist-remove-button"
          type="button"
          onClick={() => onRemove(id)}
        >
          Remove
        </button>
      </div>
    </article>
  );
}

export default DestinationCard;