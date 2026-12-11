import React, { useState, useEffect, useMemo } from 'react';
import { dbService } from '../firebase';
import { Plus, Search, Edit2, Trash2, User, Calendar, ShieldCheck, HeartPulse, X, Check, FileText } from 'lucide-react';
import { useUnit } from '../contexts/UnitContext';

export default function PatientsPanel() {
  const { activeUnitId, filterByActiveUnit } = useUnit();
  const [patients, setPatients] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [accessTypes, setAccessTypes] = useState([]);
  const [dialysisFrequencies, setDialysisFrequencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterShift, setFilterShift] = useState('');
  const [filterRoom, setFilterRoom] = useState('');
  const [filterAccess, setFilterAccess] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterTreatment, setFilterTreatment] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;

  // Modal / Form State
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  
  const [name, setName] = useState('');
  const [gender, setGender] = useState('M');
  const [birthDate, setBirthDate] = useState('');
  const [chartNumber, setChartNumber] = useState('');
  const [cpf, setCpf] = useState('');
  const [admissionDate, setAdmissionDate] = useState(new Date().toISOString().substring(0, 10));
  const [treatmentStatus, setTreatmentStatus] = useState('Ativo');
  const [dialysisFrequency, setDialysisFrequency] = useState('');
  const [dryWeight, setDryWeight] = useState('');
  const [accessType, setAccessType] = useState('');
  const [shift, setShift] = useState('');
  const [room, setRoom] = useState('');
  
  // New patient fields
  const [patientType, setPatientType] = useState('Crônico');
  const [city, setCity] = useState('');
  const [state, setState] = useState('MG');
  const [treatmentType, setTreatmentType] = useState('HD');
  const [heparina, setHeparina] = useState('');
  const [needleSize, setNeedleSize] = useState('16');
  const [phone, setPhone] = useState('');
  const [motherName, setMotherName] = useState('');
  const [address, setAddress] = useState('');
  const [number, setNumber] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [cep, setCep] = useState('');
  const [cns, setCns] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const pList = await dbService.getPatients();
      setPatients(pList);
      
      const sList = await dbService.getShifts();
      setShifts(sList);
      if (sList.length > 0) setShift(sList[0].name);

      const rList = await dbService.getRooms();
      setRooms(rList);
      if (rList.length > 0) setRoom(rList[0].name);

      const aList = await dbService.getAccessTypes();
      setAccessTypes(aList);
      if (aList.length > 0) setAccessType(aList[0].name);

      const dList = await dbService.getDialysisFrequencies();
      setDialysisFrequencies(dList);
      if (dList.length > 0) setDialysisFrequency(dList[0].name);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao carregar dados dos pacientes ou parâmetros da clínica.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const list = await dbService.getPatients();
      setPatients(list);
    } catch (err) {
      console.error(err);
    }
  };

  const showAlert = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const openAddModal = () => {
    setEditingPatient(null);
    setName('');
    setGender('M');
    setBirthDate('');
    setChartNumber('');
    setCpf('');
    setAdmissionDate(new Date().toISOString().substring(0, 10));
    setTreatmentStatus('Ativo');
    setDialysisFrequency(dialysisFrequencies.length > 0 ? dialysisFrequencies[0].name : '');
    setDryWeight('');
    setAccessType(accessTypes.length > 0 ? accessTypes[0].name : '');
    if (shifts.length > 0) setShift(shifts[0].name);
    if (rooms.length > 0) setRoom(rooms[0].name);
    
    setPatientType('Crônico');
    setCity('');
    setState('MG');
    setTreatmentType('HD');
    setHeparina('');
    setNeedleSize('16');
    setPhone('');
    setMotherName('');
    setAddress('');
    setNumber('');
    setNeighborhood('');
    setCep('');
    setCns('');
    
    setShowModal(true);
  };

  const openEditModal = (pat) => {
    setEditingPatient(pat);
    setName(pat.name);
    setGender(pat.gender === 'F' || pat.gender === 'Feminino' ? 'F' : 'M');
    setBirthDate(pat.birthDate);
    setChartNumber(pat.chartNumber || '');
    setCpf(pat.cpf || '');
    setAdmissionDate(pat.admissionDate || new Date().toISOString().substring(0, 10));
    setTreatmentStatus(pat.treatmentStatus || 'Ativo');
    setDialysisFrequency(pat.dialysisFrequency || (dialysisFrequencies.length > 0 ? dialysisFrequencies[0].name : ''));
    setDryWeight(pat.dryWeight || '');
    setAccessType(pat.accessType);
    setShift(pat.shift);
    setRoom(pat.room);
    
    setPatientType(pat.patientType || 'Crônico');
    setCity(pat.city || '');
    setState(pat.state || 'MG');
    setTreatmentType(pat.treatmentType || 'HD');
    setHeparina(pat.heparina || '');
    setNeedleSize(pat.needleSize || '16');
    setPhone(pat.phone || '');
    setMotherName(pat.motherName || '');
    setAddress(pat.address || '');
    setNumber(pat.number || '');
    setNeighborhood(pat.neighborhood || '');
    setCep(pat.cep || '');
    setCns(pat.cns || '');
    
    setShowModal(true);
  };

  const handleSavePatient = async (e) => {
    e.preventDefault();
    if (!name || !birthDate || !chartNumber) {
      return showAlert('Preencha os campos obrigatórios (Nome, Nascimento, Prontuário).', 'warning');
    }

    const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
    const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';

    const patientData = {
      ...(editingPatient || {}),
      name,
      gender: gender === 'F' ? 'Feminino' : 'Masculino',
      birthDate,
      chartNumber,
      cpf,
      phone,
      motherName,
      address,
      number,
      neighborhood,
      cep,
      cns,
      admissionDate,
      treatmentStatus,
      dialysisFrequency,
      dryWeight: parseFloat(dryWeight) || null,
      accessType,
      needleSize: accessType === 'Fístula Arteriovenosa' ? needleSize : null,
      heparina,
      shift,
      room,
      patientType,
      city,
      state,
      treatmentType,
      unitId: targetUnitId,
      unit: targetUnit
    };

    setActionLoading(true);
    try {
      let savedId = editingPatient?.id || '';
      if (editingPatient) {
        await dbService.updatePatient(editingPatient.id, patientData);
        showAlert(`Cadastro de ${name} atualizado com sucesso!`, 'success');
      } else {
        const created = await dbService.createPatient(patientData);
        savedId = created?.id || '';
        showAlert(`Paciente ${name} cadastrado com sucesso!`, 'success');
      }
      if (patientData.treatmentStatus === 'Óbito' && dbService.propagatePatientDeath) {
        await dbService.propagatePatientDeath({
          patientId: savedId,
          patientName: patientData.name,
          cpf: patientData.cpf,
          unitId: patientData.unitId,
          unit: patientData.unit,
          room: patientData.room,
          shift: patientData.shift,
          birthDate: patientData.birthDate,
          deathDate: new Date().toISOString().split('T')[0],
          skipPatientUpdate: true
        });
      }
      setShowModal(false);
      await fetchPatients();
    } catch (err) {
      showAlert('Erro ao salvar paciente.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePatient = async (id, patName) => {
    if (!window.confirm(`Tem certeza que deseja excluir o cadastro do paciente ${patName}?`)) {
      return;
    }

    setActionLoading(true);
    try {
      await dbService.deletePatient(id);
      showAlert(`Cadastro de ${patName} excluído.`, 'success');
      await fetchPatients();
    } catch (err) {
      showAlert('Erro ao excluir paciente.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const calculateAge = (birthStr) => {
    if (!birthStr) return '';
    const today = new Date();
    const birthDate = new Date(birthStr);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'Ativo':
        return { backgroundColor: 'var(--success-light)', color: 'var(--success-color)' };
      case 'Suspenso':
        return { backgroundColor: '#fffbeb', color: '#b45309' };
      case 'Transplantado':
        return { backgroundColor: '#e0f2fe', color: '#0369a1' };
      case 'Transferido':
        return { backgroundColor: '#f1f5f9', color: '#475569' };
      case 'Inativo':
        return { backgroundColor: '#f1f5f9', color: '#64748b' };
      case 'Óbito':
        return { backgroundColor: '#fecaca', color: '#dc2626' };
      default:
        return { backgroundColor: '#f1f5f9', color: '#475569' };
    }
  };

  // Filtragem de Pacientes pela Unidade Ativa
  const currentPatients = useMemo(() => {
    const list = filterByActiveUnit(patients);
    return list.length > 0 ? list : (patients || []);
  }, [patients, activeUnitId]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterShift, filterRoom, filterAccess, filterStatus, filterTreatment, activeUnitId]);

  // Filtered Patients List
  const filteredPatients = currentPatients.filter((pat) => {
    const term = (searchTerm || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const termCpf = term.replace(/\D/g, '');
    
    const pName = (pat.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const pChart = (pat.chartNumber || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const pCpf = (pat.cpf || '').replace(/\D/g, '');

    const normRoomName = (r) => String(r || '').replace(/Sal[ãa]o\s*0?(\d)/i, 'Salão 0$1').trim();
    const matchesName = pName.includes(term) || pChart.includes(term) || (termCpf && pCpf.includes(termCpf));
    const matchesShift = filterShift ? pat.shift === filterShift : true;
    const matchesRoom = filterRoom ? normRoomName(pat.room) === normRoomName(filterRoom) : true;
    const matchesAccess = filterAccess ? pat.accessType === filterAccess : true;
    const matchesStatus = filterStatus ? pat.treatmentStatus === filterStatus : pat.treatmentStatus !== 'Óbito';
    const matchesTreatment = filterTreatment ? pat.treatmentType === filterTreatment : true;
    return matchesName && matchesShift && matchesRoom && matchesAccess && matchesStatus && matchesTreatment;
  });

  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / pageSize));
  const paginatedPatients = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPatients.slice(start, start + pageSize);
  }, [filteredPatients, currentPage, pageSize]);

  // Calculate statistics
  const totalCount = currentPatients.length;
  const activeCount = currentPatients.filter(p => p.treatmentStatus === 'Ativo').length;
  const transplantCount = currentPatients.filter(p => p.treatmentStatus === 'Transplantado').length;
  const deathCount = currentPatients.filter(p => p.treatmentStatus === 'Óbito').length;

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}>Carregando cadastro de pacientes...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1>Cadastro de Pacientes</h1>
            <p>Gerencie as fichas clínicas dos pacientes em tratamento de hemodiálise, turnos e salas.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={18} />
              <span>Adicionar Paciente</span>
            </button>
          </div>
        </div>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type}`} style={{ marginBottom: '1.5rem' }}>
          <span>{message.text}</span>
        </div>
      )}

      {/* KPI stats cards */}
      <div className="grid grid-cols-4" style={{ marginBottom: '1.5rem' }}>
        <div className="card" style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <User size={16} color="var(--primary-color)" />
            <span style={styles.kpiLabel}>Total Geral</span>
          </div>
          <div style={styles.kpiValue}>{totalCount}</div>
          <div style={styles.kpiFooter}>Registros históricos</div>
        </div>

        <div className="card" style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <Check size={16} color="var(--success-color)" />
            <span style={styles.kpiLabel}>Pacientes Ativos</span>
          </div>
          <div style={styles.kpiValue} style={{ ...styles.kpiValue, color: 'var(--success-color)' }}>{activeCount}</div>
          <div style={styles.kpiFooter}>Em tratamento clínico</div>
        </div>

        <div className="card" style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <HeartPulse size={16} color="var(--secondary-color)" />
            <span style={styles.kpiLabel}>Transplantados</span>
          </div>
          <div style={styles.kpiValue} style={{ ...styles.kpiValue, color: '#0369a1' }}>{transplantCount}</div>
          <div style={styles.kpiFooter}>Reabilitação bem sucedida</div>
        </div>

        <div className="card" style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <X size={16} color="#dc2626" />
            <span style={styles.kpiLabel}>Óbitos no Período</span>
          </div>
          <div style={styles.kpiValue} style={{ ...styles.kpiValue, color: '#dc2626' }}>{deathCount}</div>
          <div style={styles.kpiFooter}>Indicador de mortalidade</div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="card" style={styles.filterCard}>
        <div style={styles.filterRow}>
          {/* Name/Chart Search */}
          <div className="form-group" style={{ flex: '2 1 220px', marginBottom: 0 }}>
            <label htmlFor="search-name">Busca</label>
            <div style={styles.searchWrapper}>
              <Search size={16} style={styles.searchIcon} />
              <input
                id="search-name"
                type="text"
                className="form-control"
                style={{ paddingLeft: '2.25rem' }}
                placeholder="Nome, prontuário ou CPF..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Status Filter */}
          <div className="form-group" style={{ flex: '1 1 130px', marginBottom: 0 }}>
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              className="form-control"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="Ativo">Ativo</option>
              <option value="Suspenso">Suspenso</option>
              <option value="Transplantado">Transplantado</option>
              <option value="Transferido">Transferido</option>
              <option value="Inativo">Inativo</option>
              <option value="Óbito">Óbito</option>
            </select>
          </div>

          {/* Shift Filter */}
          <div className="form-group" style={{ flex: '1 1 130px', marginBottom: 0 }}>
            <label htmlFor="filter-shift">Turno</label>
            <select
              id="filter-shift"
              className="form-control"
              value={filterShift}
              onChange={(e) => setFilterShift(e.target.value)}
            >
              <option value="">Todos</option>
              {shifts.map(sh => (
                <option key={sh.id} value={sh.name}>{sh.name}</option>
              ))}
            </select>
          </div>

          {/* Room Filter */}
          <div className="form-group" style={{ flex: '1 1 130px', marginBottom: 0 }}>
            <label htmlFor="filter-room">Salão</label>
            <select
              id="filter-room"
              className="form-control"
              value={filterRoom}
              onChange={(e) => setFilterRoom(e.target.value)}
            >
              <option value="">Todos</option>
              {rooms.map(rm => (
                <option key={rm.id} value={rm.name}>{rm.name}</option>
              ))}
            </select>
          </div>

          {/* Access Filter */}
          <div className="form-group" style={{ flex: '1 1 150px', marginBottom: 0 }}>
            <label htmlFor="filter-access">Acesso</label>
            <select
              id="filter-access"
              className="form-control"
              value={filterAccess}
              onChange={(e) => setFilterAccess(e.target.value)}
            >
              <option value="">Todos</option>
              {accessTypes.map(ac => (
                <option key={ac.id} value={ac.name}>{ac.name}</option>
              ))}
            </select>
          </div>

          {/* Treatment Filter */}
          <div className="form-group" style={{ flex: '1 1 140px', marginBottom: 0 }}>
            <label htmlFor="filter-treatment">Tratamento</label>
            <select
              id="filter-treatment"
              className="form-control"
              value={filterTreatment}
              onChange={(e) => setFilterTreatment(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="HD">HD</option>
              <option value="TTO Con.">TTO Con.</option>
              <option value="APD">APD</option>
              <option value="CAPD">CAPD</option>
              <option value="DPI">DPI</option>
              <option value="TX-Renal">TX-Renal</option>
            </select>
          </div>
        </div>
      </div>

      {/* Patients Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {filteredPatients.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            Não encontramos pacientes correspondentes aos filtros aplicados.
          </div>
        ) : (
          <>
            <div className="table-container" style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}>
              <table>
                <thead>
                  <tr>
                    <th>Paciente</th>
                    <th>Idade</th>
                    <th>Status</th>
                    <th>Acesso</th>
                    <th>Turno</th>
                    <th>Frequência</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPatients.map((pat) => (
                    <tr key={pat.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: '600' }}>{pat.name}</span>
                          {pat.treatmentType && (
                            <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)', fontSize: '0.65rem', padding: '1px 4px', textTransform: 'uppercase' }}>
                              {pat.treatmentType}
                            </span>
                          )}
                          {pat.patientType && (
                            <span className="badge" style={{ backgroundColor: '#f1f5f9', color: '#475569', fontSize: '0.65rem', padding: '1px 4px' }}>
                              {pat.patientType}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                          <span>Pront: <strong>{pat.chartNumber || '-'}</strong></span>
                          {pat.cpf && <span>• CPF: {pat.cpf}</span>}
                          {pat.phone && <span>• Tel: {pat.phone}</span>}
                        </div>
                      </td>
                      <td>
                        <div>{calculateAge(pat.birthDate) ? `${calculateAge(pat.birthDate)} anos • ` : ''}{(pat.gender === 'F' || pat.gender === 'Feminino') ? 'F' : 'M'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {pat.neighborhood ? `${pat.neighborhood}, ${pat.city || 'Betim'}` : (pat.city && `${pat.city} - ${pat.state || 'MG'}`)}
                        </div>
                      </td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            ...getStatusBadgeStyle(pat.treatmentStatus)
                          }}
                        >
                          {pat.treatmentStatus || 'Ativo'}
                        </span>
                      </td>
                      <td>
                        {pat.accessType ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <span
                              className="badge"
                              style={{
                                backgroundColor: (pat.accessType || '').includes('Fístula') ? 'var(--success-light)' : 'var(--danger-light)',
                                color: (pat.accessType || '').includes('Fístula') ? 'var(--success-color)' : 'var(--danger-color)',
                                fontSize: '0.75rem',
                                textTransform: 'none',
                                letterSpacing: 'normal'
                              }}
                            >
                              {pat.accessType} {pat.needleSize ? `(Ag.${pat.needleSize})` : ''}
                            </span>
                            {pat.heparina && (
                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: '700',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                backgroundColor: '#eff6ff',
                                color: '#1d4ed8',
                                border: '1px solid #bfdbfe',
                                width: 'fit-content'
                              }}>
                                💉 {pat.heparina}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>-</span>
                        )}
                      </td>
                      <td>
                        {pat.shift ? (
                          <>
                            <div style={{ fontWeight: '600' }}>{pat.shift}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{pat.room}</div>
                          </>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>-</span>
                        )}
                      </td>
                      <td>
                        {pat.dialysisFrequency ? (
                          <>
                            <div style={{ fontSize: '0.85rem' }}>{pat.dialysisFrequency}</div>
                            {pat.dryWeight && <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Peso Seco: <strong>{pat.dryWeight} kg</strong></div>}
                          </>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ambulatorial</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.375rem' }}>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '0.375rem', borderRadius: '4px' }}
                            onClick={() => openEditModal(pat)}
                            title="Editar cadastro"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '0.375rem', borderRadius: '4px', color: 'var(--danger-color)' }}
                            onClick={() => handleDeletePatient(pat.id, pat.name)}
                            title="Excluir paciente"
                            disabled={actionLoading}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {filteredPatients.length > pageSize && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1.25rem',
                borderTop: '1px solid var(--border-color, #e2e8f0)',
                backgroundColor: 'var(--bg-light, #f8fafc)',
                fontSize: '0.85rem',
                flexWrap: 'wrap',
                gap: '0.5rem'
              }}>
                <span style={{ color: 'var(--text-secondary, #64748b)' }}>
                  Mostrando {Math.min((currentPage - 1) * pageSize + 1, filteredPatients.length)} a {Math.min(currentPage * pageSize, filteredPatients.length)} de {filteredPatients.length} pacientes
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem' }}
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  >
                    Anterior
                  </button>
                  <span style={{ fontWeight: '600', padding: '0 0.5rem' }}>
                    Página {currentPage} de {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem' }}
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  >
                    Próximo
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal Add/Edit Patient */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h3>{editingPatient ? 'Editar Ficha do Paciente' : 'Cadastrar Novo Paciente'}</h3>
              <button
                style={styles.closeModalBtn}
                onClick={() => setShowModal(false)}
                disabled={actionLoading}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSavePatient}>
              <div className="modal-body">
                {/* Row 1: Name & Chart */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: '2 1 300px' }}>
                    <label htmlFor="pat-form-name">Nome</label>
                    <input
                      id="pat-form-name"
                      type="text"
                      className="form-control"
                      placeholder="Ex: Carlos Alberto de Oliveira"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '1 1 150px' }}>
                    <label htmlFor="pat-form-chart">Prontuário</label>
                    <input
                      id="pat-form-chart"
                      type="text"
                      className="form-control"
                      placeholder="Ex: PR-1025"
                      value={chartNumber}
                      onChange={(e) => setChartNumber(e.target.value)}
                      required
                      disabled={actionLoading}
                    />
                  </div>
                </div>

                {/* Row 2: CPF, Sex, BirthDate */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: 1.2 }}>
                    <label htmlFor="pat-form-cpf">CPF</label>
                    <input
                      id="pat-form-cpf"
                      type="text"
                      className="form-control"
                      placeholder="Ex: 000.000.000-00"
                      value={cpf}
                      onChange={(e) => setCpf(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 0.8 }}>
                    <label htmlFor="pat-form-gender">Sexo</label>
                    <select
                      id="pat-form-gender"
                      className="form-control"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      disabled={actionLoading}
                    >
                      <option value="M">Masculino</option>
                      <option value="F">Feminino</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label htmlFor="pat-form-birth">Nascimento</label>
                    <input
                      id="pat-form-birth"
                      type="date"
                      className="form-control"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      required
                      disabled={actionLoading}
                    />
                  </div>
                </div>

                {/* Contatos & Filiação */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: '1 1 180px' }}>
                    <label htmlFor="pat-form-phone">Telefone</label>
                    <input
                      id="pat-form-phone"
                      type="text"
                      className="form-control"
                      placeholder="Ex: (31) 99999-9999"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '1 1 160px' }}>
                    <label htmlFor="pat-form-cns">CNS</label>
                    <input
                      id="pat-form-cns"
                      type="text"
                      className="form-control"
                      placeholder="Cartão SUS (15 dígitos)"
                      value={cns}
                      onChange={(e) => setCns(e.target.value)}
                      disabled={actionLoading}
                      maxLength={15}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '1.5 1 220px' }}>
                    <label htmlFor="pat-form-mother">Mãe</label>
                    <input
                      id="pat-form-mother"
                      type="text"
                      className="form-control"
                      placeholder="Nome completo da mãe"
                      value={motherName}
                      onChange={(e) => setMotherName(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                </div>

                {/* Endereço Residencial Oficial */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: '2 1 220px' }}>
                    <label htmlFor="pat-form-addr">Endereço</label>
                    <input
                      id="pat-form-addr"
                      type="text"
                      className="form-control"
                      placeholder="Logradouro"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '0.6 1 80px' }}>
                    <label htmlFor="pat-form-num">Número</label>
                    <input
                      id="pat-form-num"
                      type="text"
                      className="form-control"
                      placeholder="Nº"
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '1.2 1 140px' }}>
                    <label htmlFor="pat-form-bairro">Bairro</label>
                    <input
                      id="pat-form-bairro"
                      type="text"
                      className="form-control"
                      placeholder="Bairro"
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '0.8 1 110px' }}>
                    <label htmlFor="pat-form-cep">CEP</label>
                    <input
                      id="pat-form-cep"
                      type="text"
                      className="form-control"
                      placeholder="00000-000"
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                </div>

                {/* Row 2.5: City, State, Patient Type, Treatment Type */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: '1.2 1 180px' }}>
                    <label htmlFor="pat-form-city">Município</label>
                    <input
                      id="pat-form-city"
                      type="text"
                      className="form-control"
                      placeholder="Ex: Betim"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '0.5 1 80px' }}>
                    <label htmlFor="pat-form-state">Estado</label>
                    <input
                      id="pat-form-state"
                      type="text"
                      className="form-control"
                      placeholder="Ex: MG"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      disabled={actionLoading}
                      maxLength={2}
                    />
                  </div>
                  <div className="form-group" style={{ flex: '1 1 140px' }}>
                    <label htmlFor="pat-form-pat-type">Tipo</label>
                    <select
                      id="pat-form-pat-type"
                      className="form-control"
                      value={patientType}
                      onChange={(e) => setPatientType(e.target.value)}
                      disabled={actionLoading}
                    >
                      <option value="Crônico">Crônico</option>
                      <option value="Agudo">Agudo</option>
                      <option value="Trânsito">Trânsito</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ flex: '1 1 140px' }}>
                    <label htmlFor="pat-form-treat-type">Tratamento</label>
                    <select
                      id="pat-form-treat-type"
                      className="form-control"
                      value={treatmentType}
                      onChange={(e) => setTreatmentType(e.target.value)}
                      disabled={actionLoading}
                    >
                      <option value="HD">HD (Hemodiálise)</option>
                      <option value="TTO Con.">TTO Con. (Conservador)</option>
                      <option value="APD">APD (Diálise Peritoneal Automatizada)</option>
                      <option value="CAPD">CAPD (Diálise Peritoneal Ambulatorial Contínua)</option>
                      <option value="DPI">DPI (Diálise Peritoneal Intermitente)</option>
                      <option value="TX-Renal">TX-Renal (Transplante)</option>
                    </select>
                  </div>
                </div>

                {/* Row 3: Admission Date, Treatment Status, dry Weight */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: 1.2 }}>
                    <label htmlFor="pat-form-admission">Admissão</label>
                    <input
                      id="pat-form-admission"
                      type="date"
                      className="form-control"
                      value={admissionDate}
                      onChange={(e) => setAdmissionDate(e.target.value)}
                      required
                      disabled={actionLoading}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label htmlFor="pat-form-status">Status</label>
                    <select
                      id="pat-form-status"
                      className="form-control"
                      value={treatmentStatus}
                      onChange={(e) => setTreatmentStatus(e.target.value)}
                      disabled={actionLoading}
                    >
                      <option value="Ativo">Ativo</option>
                      <option value="Suspenso">Suspenso</option>
                      <option value="Transplantado">Transplantado</option>
                      <option value="Transferido">Transferido</option>
                      <option value="Inativo">Inativo</option>
                      <option value="Óbito">Óbito</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ flex: 0.8 }}>
                    <label htmlFor="pat-form-weight">Peso</label>
                    <input
                      id="pat-form-weight"
                      type="text"
                      className="form-control"
                      placeholder="Ex: 72.5"
                      value={dryWeight}
                      onChange={(e) => setDryWeight(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                </div>

                {/* Access, Agulha, Heparina & Frequency */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: 1.2 }}>
                    <label htmlFor="pat-form-access">Acesso</label>
                    <select
                      id="pat-form-access"
                      className="form-control"
                      value={accessType}
                      onChange={(e) => setAccessType(e.target.value)}
                      disabled={actionLoading}
                    >
                      {accessTypes.map(ac => (
                        <option key={ac.id} value={ac.name}>{ac.name}</option>
                      ))}
                    </select>
                  </div>

                  {accessType === 'Fístula Arteriovenosa' && (
                    <div className="form-group" style={{ flex: 0.8 }}>
                      <label htmlFor="pat-form-needle">Agulha</label>
                      <select
                        id="pat-form-needle"
                        className="form-control"
                        value={needleSize}
                        onChange={(e) => setNeedleSize(e.target.value)}
                        disabled={actionLoading}
                      >
                        <option value="15">Agulha 15</option>
                        <option value="16">Agulha 16</option>
                        <option value="17">Agulha 17</option>
                      </select>
                    </div>
                  )}

                  <div className="form-group" style={{ flex: 1 }}>
                    <label htmlFor="pat-form-heparina">Heparina</label>
                    <input
                      id="pat-form-heparina"
                      type="text"
                      className="form-control"
                      placeholder="Ex: 1,5 ml, 2,0 ml, NA"
                      value={heparina}
                      onChange={(e) => setHeparina(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>

                  <div className="form-group" style={{ flex: 1 }}>
                    <label htmlFor="pat-form-freq">Escala</label>
                    <select
                      id="pat-form-freq"
                      className="form-control"
                      value={dialysisFrequency}
                      onChange={(e) => setDialysisFrequency(e.target.value)}
                      disabled={actionLoading}
                    >
                      {dialysisFrequencies.map(df => (
                        <option key={df.id} value={df.name}>{df.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Row: Shift & Room (DYNAMIC) */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label htmlFor="pat-form-shift">Turno</label>
                    <select
                      id="pat-form-shift"
                      className="form-control"
                      value={shift}
                      onChange={(e) => setShift(e.target.value)}
                      disabled={actionLoading}
                    >
                      {shifts.map(sh => (
                        <option key={sh.id} value={sh.name}>{sh.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label htmlFor="pat-form-room">Salão</label>
                    <select
                      id="pat-form-room"
                      className="form-control"
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                      disabled={actionLoading}
                    >
                      {rooms.map(rm => (
                        <option key={rm.id} value={rm.name}>{rm.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={actionLoading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={actionLoading}
                >
                  <Check size={16} />
                  <span>{actionLoading ? 'Salvando...' : 'Salvar Ficha'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '0.5rem 0',
  },
  header: {
    marginBottom: '2rem',
  },
  kpiCard: {
    padding: '1.25rem',
    backgroundColor: '#ffffff',
  },
  kpiHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    marginBottom: '0.5rem',
  },
  kpiLabel: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.02em',
  },
  kpiValue: {
    fontSize: '2rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    lineHeight: '1.1',
  },
  kpiFooter: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '0.5rem',
  },
  filterCard: {
    padding: '1.25rem 1.5rem',
    marginBottom: '1.5rem',
    backgroundColor: '#ffffff',
  },
  filterRow: {
    display: 'flex',
    gap: '1.25rem',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
  },
  searchWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: '0.75rem',
    color: 'var(--text-muted)',
    pointerEvents: 'none',
  },
  closeModalBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  }
};
