import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        SwiftParcel
      </Link>

      <div className="nav-links">
        <Link to="/" className="nav-link">
          Login
        </Link>
        {token && (
          <>
            <Link to="/book" className="nav-link">
              Book Parcel
            </Link>
            <Link to="/my-parcels" className="nav-link">
              My Parcels
            </Link>
          </>
        )}
        {token && role === 'agent' && (
          <Link to="/agent" className="nav-link">
            Agent Panel
          </Link>
        )}
      </div>

      {token && (
        <div className="nav-user">
          <span>
            {customer?.name} ({role})
          </span>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}

export default NavBar;
