import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchUsers,
  updateUserRole,
  deleteUser,
  clearUserMessage,
} from "../../features/users/usersSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import { formatDate } from "../../utils/format.js";

export default function AdminUsers() {
  const dispatch = useDispatch();
  const { items, loading, error, success } = useSelector((state) => state.users);
  const { user: me } = useSelector((state) => state.auth);
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchUsers());
    dispatch(clearUserMessage());
  }, [dispatch]);

  const handleSearch = (e) => {
    e.preventDefault();
    dispatch(fetchUsers(search.trim()));
  };

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Accounts</span>
          <h1>Users</h1>
          <p className="muted">{items.length} registered accounts</p>
        </div>
      </div>

      <Message type="success" onClose={() => dispatch(clearUserMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearUserMessage())}>{error}</Message>

      <div className="panel">
        <form className="toolbar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
          {search && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearch("");
                dispatch(fetchUsers());
              }}
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <Loader label="Loading users…" />
        ) : items.length === 0 ? (
          <p className="muted">No users found.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Joined</th>
                  <th>Role</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((user) => {
                  const isSelf = user._id === me?._id;
                  return (
                    <tr key={user._id}>
                      <td>
                        <strong>{user.name}</strong>
                        {isSelf && <small>You</small>}
                      </td>
                      <td>{user.email}</td>
                      <td>{user.phone || "—"}</td>
                      <td>{formatDate(user.createdAt)}</td>
                      <td>
                        <select
                          value={user.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            dispatch(updateUserRole({ id: user._id, role: e.target.value }))
                          }
                        >
                          <option value="customer">Customer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isSelf}
                          onClick={() => {
                            if (window.confirm(`Remove ${user.name}?`)) dispatch(deleteUser(user._id));
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
