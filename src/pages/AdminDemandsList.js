import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/home.css'
import { useTranslation } from '../i18n/LanguageProvider';

const AdminDemandsList = () => {
  const [demands, setDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const demandsPerPage = 10;

  const { t, lang } = useTranslation();

  useEffect(() => {
    const fetchDemands = async () => {
      try {
        const response = await axios.get('https://depanini.onrender.com/api/demandes');
        // Access the "demandes" array from the response data
        setDemands(response.data.demandes || []);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchDemands();
  }, []);

  // Filter demands based on search term
  const filteredDemands = demands.filter(demand => 
    (demand.nom_prenom?.toLowerCase().includes(searchTerm.toLowerCase()) || 
     demand.nomPrenom?.toLowerCase().includes(searchTerm.toLowerCase())) || // Handle both nom_prenom and nomPrenom
    demand.telephone?.includes(searchTerm) ||
    demand.region?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination logic
  const indexOfLastDemand = currentPage * demandsPerPage;
  const indexOfFirstDemand = indexOfLastDemand - demandsPerPage;
  const currentDemands = filteredDemands.slice(indexOfFirstDemand, indexOfLastDemand);
  const totalPages = Math.ceil(filteredDemands.length / demandsPerPage);

  if (loading) return <div className="loading">{t('admin.loading')}</div>;
  if (error) return <div className="error">{t('admin.error')} {error}</div>;

  return (
    <div className="admin-dashboard">
      <h1>{t('admin.title')}</h1>
      
      <div className="dashboard-controls">
        <div className="search-container">
          <input
            type="text"
            placeholder={t('admin.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <span className="search-icon">🔍</span>
        </div>
        <div className="total-count">
          {t('admin.total').replace('{count}', filteredDemands.length)}
        </div>
      </div>

      <div className="demands-table-container">
        <table className="demands-table">
          <thead>
            <tr>
              <th>{t('admin.table.id')}</th>
              <th>{t('admin.table.name')}</th>
              <th>{t('admin.table.phone')}</th>
              <th>{t('admin.table.type')}</th>
              <th>{t('admin.table.region')}</th>
              <th>{t('admin.table.property')}</th>
              <th>{t('admin.table.budget')}</th>
              <th>{t('admin.table.date')}</th>
              <th>{t('admin.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {currentDemands.map((demand) => (
              <tr key={demand.id}>
                <td>{demand.id}</td>
                <td>{demand.nom_prenom || demand.nomPrenom}</td>
                <td>{demand.telephone}</td>
                <td>
                  {demand.type_location === 'location_jour' && t('demande.options.location_jour')}
                  {demand.type_location === 'location_mois' && t('demande.options.location_mois')}
                  {demand.type_location === 'achat' && t('demande.options.achat')}
                </td>
                <td>{demand.region}</td>
                <td>
                  {demand.type_bien === 'appartement' && t('demande.options.appartement')}
                  {demand.type_bien === 'villa' && t('demande.options.villa')}
                  {demand.type_bien === 'terrain' && t('demande.options.terrain')}
                  {demand.type_bien === 'local_commercial' && t('demande.options.local_commercial')}
                </td>
                <td>{demand.budget?.toLocaleString()}</td>
                <td>{demand.createdAt ? new Date(demand.createdAt).toLocaleDateString(lang) : t('admin.notAvailable')}</td>
                <td>
                  <button className="action-btn view-btn">{t('admin.actions.view')}</button>
                  <button className="action-btn delete-btn">{t('admin.actions.delete')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button 
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
          >
            {t('admin.pagination.prev')}
          </button>
          
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
            <button
              key={number}
              onClick={() => setCurrentPage(number)}
              className={currentPage === number ? 'active' : ''}
            >
              {number}
            </button>
          ))}
          
          <button 
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
          >
            {t('admin.pagination.next')}
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminDemandsList;