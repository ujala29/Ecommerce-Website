import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    useGetSellerOrdersQuery,
    useGeneratePIMutation,
    useGenerateCIMutation,
    useGeneratePackingListMutation,
    useUploadAWBMutation,
    useGetOrderDocumentsQuery,
    useUpdateOrderMutation
} from '../redux/slices/apiSlice';
import {
    FileText, Download, Upload, Plus, ChevronDown, ChevronUp,
    Package, Truck, Check, Loader, ShoppingCart, Edit, Eye
} from 'lucide-react';

// --- Modals ---

const PreparePIModal = ({ isOpen, onClose, order, onGenerate }) => {
    const [formData, setFormData] = useState({
        buyerName: '',
        buyerCompany: '',
        buyerAddress: '',
        buyerEmail: '',
        buyerPhone: '',
        paymentTerms: '',
        commercialTerm: '',
        products: []
    });

    useEffect(() => {
        if (order && isOpen) {
            setFormData({
                buyerName: order.buyerDetails?.name || order.userId?.name || '',
                buyerCompany: order.buyerDetails?.company || '',
                buyerAddress: order.buyerDetails?.address || '',
                buyerEmail: order.buyerDetails?.email || order.userId?.email || '',
                buyerPhone: order.buyerDetails?.phone || order.userId?.phone || '',
                paymentTerms: order.paymentTerms || '',
                commercialTerm: order.commercialTerm || 'EXW',
                products: order.products ? order.products.map(p => ({ ...p, unitPrice: p.unitPrice || 0, quantity: p.quantity || 0 })) : []
            });
        }
    }, [order, isOpen]);

    if (!isOpen) return null;

    const handleProductChange = (index, field, value) => {
        const newProducts = [...formData.products];
        newProducts[index] = { ...newProducts[index], [field]: value };
        // Recalculate total if needed, but backend handles totalAmount usually. 
        // We'll calculate rudimentary total for display
        newProducts[index].totalPrice = Number(newProducts[index].quantity) * Number(newProducts[index].unitPrice);
        setFormData({ ...formData, products: newProducts });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onGenerate({
            buyerDetails: {
                name: formData.buyerName,
                company: formData.buyerCompany,
                address: formData.buyerAddress,
                email: formData.buyerEmail,
                phone: formData.buyerPhone
            },
            paymentTerms: formData.paymentTerms,
            commercialTerm: formData.commercialTerm,
            products: formData.products // Send updated products
        });
    };

    const calculateTotal = () => {
        return formData.products.reduce((acc, curr) => acc + (Number(curr.quantity) * Number(curr.unitPrice)), 0);
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl p-6 my-8" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-bold mb-4">Prepare Proforma Invoice</h3>
                <form onSubmit={handleSubmit} className="space-y-4">

                    {/* Buyer Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                        <div>
                            <label className="block text-sm font-medium mb-1">Buyer Name</label>
                            <input
                                type="text"
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.buyerName}
                                onChange={e => setFormData({ ...formData, buyerName: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Buyer Company</label>
                            <input
                                type="text"
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.buyerCompany}
                                onChange={e => setFormData({ ...formData, buyerCompany: e.target.value })}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium mb-1">Buyer Address</label>
                            <textarea
                                className="w-full border rounded-lg px-3 py-2"
                                rows="2"
                                value={formData.buyerAddress}
                                onChange={e => setFormData({ ...formData, buyerAddress: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Email</label>
                            <input
                                type="email"
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.buyerEmail}
                                onChange={e => setFormData({ ...formData, buyerEmail: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Phone</label>
                            <input
                                type="text"
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.buyerPhone}
                                onChange={e => setFormData({ ...formData, buyerPhone: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Terms Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Payment Terms</label>
                            <input
                                type="text"
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.paymentTerms}
                                onChange={e => setFormData({ ...formData, paymentTerms: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Incoterm</label>
                            <select
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.commercialTerm}
                                onChange={e => setFormData({ ...formData, commercialTerm: e.target.value })}
                            >
                                <option value="EXW">EXW</option>
                                <option value="FOB">FOB</option>
                                <option value="CIF">CIF</option>
                                <option value="DDP_AIR">DDP (Air)</option>
                                <option value="DDP_SEA">DDP (Sea)</option>
                            </select>
                        </div>
                    </div>

                    {/* Product Table */}
                    <div>
                        <h4 className="font-semibold mb-2">Order Products (Modify Quantities & Prices)</h4>
                        <div className="border rounded-lg overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-100 text-gray-700 font-bold">
                                    <tr>
                                        <th className="px-4 py-2 w-1/4">Style</th>
                                        <th className="px-4 py-2 w-1/6">Qty</th>
                                        <th className="px-4 py-2 w-1/6">Price ($)</th>
                                        <th className="px-4 py-2 w-1/6 text-right">Amount ($)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {formData.products.map((product, index) => (
                                        <tr key={index}>
                                            <td className="px-4 py-2">{product.styleName || product.name || 'Product'}</td>
                                            <td className="px-4 py-2">
                                                <input
                                                    type="number"
                                                    className="w-full border rounded px-2 py-1"
                                                    value={product.quantity}
                                                    onChange={e => handleProductChange(index, 'quantity', Number(e.target.value))}
                                                />
                                            </td>
                                            <td className="px-4 py-2">
                                                <input
                                                    type="number"
                                                    className="w-full border rounded px-2 py-1"
                                                    value={product.unitPrice}
                                                    onChange={e => handleProductChange(index, 'unitPrice', Number(e.target.value))}
                                                />
                                            </td>
                                            <td className="px-4 py-2 text-right">
                                                ${(product.quantity * product.unitPrice).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                    <tr className="bg-gray-50 font-bold">
                                        <td colSpan="3" className="px-4 py-2 text-right">Total:</td>
                                        <td className="px-4 py-2 text-right">${calculateTotal().toFixed(2)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">Save & Generate PI</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const PrepareCIModal = ({ isOpen, onClose, onGenerate }) => {
    const [formData, setFormData] = useState({
        freightCharges: 0,
        hsnCodes: '',
        awbNumber: ''
    });

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onGenerate({
            freightCharges: Number(formData.freightCharges),
            hsnCodes: formData.hsnCodes.split(',').map(s => s.trim()),
            awbNumber: formData.awbNumber
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-bold mb-4">Prepare Commercial Invoice</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Freight Charges ($)</label>
                        <input
                            type="number"
                            className="w-full border rounded-lg px-3 py-2"
                            value={formData.freightCharges}
                            onChange={e => setFormData({ ...formData, freightCharges: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">HS Codes (comma separated)</label>
                        <input
                            type="text"
                            placeholder="620442, 620443"
                            className="w-full border rounded-lg px-3 py-2"
                            value={formData.hsnCodes}
                            onChange={e => setFormData({ ...formData, hsnCodes: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">AWB Number (Optional)</label>
                        <input
                            type="text"
                            className="w-full border rounded-lg px-3 py-2"
                            value={formData.awbNumber}
                            onChange={e => setFormData({ ...formData, awbNumber: e.target.value })}
                        />
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Generate CI</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const PreparePLModal = ({ isOpen, onClose, onGenerate }) => {
    const [formData, setFormData] = useState({
        totalWeight: '',
        numberOfCartons: 1,
        cartonWeight: ''
    });

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        // Simple carton generation for MVP
        const cartons = Array(Number(formData.numberOfCartons)).fill({
            weight: Number(formData.cartonWeight),
            dimensions: '60x40x40' // default
        });

        onGenerate({
            totalWeight: Number(formData.totalWeight),
            cartonDetails: cartons
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-bold mb-4">Prepare Packing List</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Total Net Weight (kg)</label>
                        <input
                            type="number"
                            className="w-full border rounded-lg px-3 py-2"
                            value={formData.totalWeight}
                            onChange={e => setFormData({ ...formData, totalWeight: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">No. of Cartons</label>
                            <input
                                type="number"
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.numberOfCartons}
                                onChange={e => setFormData({ ...formData, numberOfCartons: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Weight per Carton</label>
                            <input
                                type="number"
                                className="w-full border rounded-lg px-3 py-2"
                                value={formData.cartonWeight}
                                onChange={e => setFormData({ ...formData, cartonWeight: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">Generate PL</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


// Sub-component for each order row to manage its own documents state
const OrderDocumentRow = ({ order: initialOrder, autoExpand, autoGenerate }) => {
    const [order, setOrder] = useState(initialOrder); // Local state to reflect immediate updates
    const [expanded, setExpanded] = useState(autoExpand || false);
    const hasGeneratedRef = useRef(false);

    // Queries & Mutations
    const { data: docResponse, isLoading: docsLoading, refetch } = useGetOrderDocumentsQuery(order._id, {
        skip: !expanded
    });

    const [updateOrder, { isLoading: updateLoading }] = useUpdateOrderMutation();
    const [generatePI, { isLoading: piLoading }] = useGeneratePIMutation();
    const [generateCI, { isLoading: ciLoading }] = useGenerateCIMutation();
    const [generatePL, { isLoading: plLoading }] = useGeneratePackingListMutation();
    const [uploadAWB, { isLoading: awbLoading }] = useUploadAWBMutation();

    const [modalOpen, setModalOpen] = useState(null); // 'PI', 'CI', 'PL', 'AWB'

    // AWB State
    const [awbData, setAwbData] = useState({ trackingNumber: '', courier: '', estimatedDelivery: '' });

    // Handlers
    const handleGeneratePI = async (data) => {
        try {
            // 1. Update Order First
            const updatedOrder = await updateOrder({ id: order._id, ...data }).unwrap();
            setOrder(updatedOrder.data); // Update local state

            // 2. Generate PI
            await generatePI(order._id).unwrap();

            setModalOpen(null);
            refetch();
            alert('PI Generated Successfully!');
        } catch (err) {
            console.error('Error generating PI:', err);
            alert('Failed to generate PI');
        }
    };

    const handleGenerateCI = async (data) => {
        try {
            await generateCI({ orderId: order._id, ...data }).unwrap();
            setModalOpen(null);
            refetch();
            alert('Commercial Invoice Generated!');
        } catch (err) {
            console.error(err);
            alert('Failed to generate CI');
        }
    };

    const handleGeneratePL = async (data) => {
        try {
            await generatePL({ orderId: order._id, ...data }).unwrap();
            setModalOpen(null);
            refetch();
            alert('Packing List Generated!');
        } catch (err) {
            console.error(err);
            alert('Failed to generate PL');
        }
    };

    const handleUploadAWB = async (e) => {
        e.preventDefault();
        try {
            await uploadAWB({ orderId: order._id, ...awbData }).unwrap();
            setModalOpen(null);
            refetch();
            alert('AWB Uploaded Successfully!');
        } catch (err) {
            console.error('Error uploading AWB:', err);
            alert('Failed to upload AWB');
        }
    };

    const downloadDocument = async (docId, fileName) => {
        try {
            const token = JSON.parse(localStorage.getItem('user'))?.token;
            const downloadUrl = `${import.meta.env.VITE_API_URL}/documents/${docId}/download`;
            const res = await fetch(downloadUrl, { headers: { Authorization: `Bearer ${token}` } });
            if (!res.ok) throw new Error('Download failed');
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            console.error("Download error:", err);
            alert("Failed to download document");
        }
    };

    const documents = docResponse?.data || [];
    const piDoc = documents.find(d => d.documentType === 'PI');
    const ciDoc = documents.find(d => d.documentType === 'CI');
    const plDoc = documents.find(d => d.documentType === 'PACKING_LIST');
    const awbDoc = documents.find(d => d.documentType === 'AWB');

    return (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all mb-4">
            <div className="p-4 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        <ShoppingCart className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-900">{order.piNumber || `Order #${order._id.slice(-6)}`}</h3>
                        <p className="text-sm text-gray-500">Buyer: {order.userId?.name || order.buyerDetails?.name || 'Unknown'}</p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">Status:</span>
                        <span className="font-medium px-2 py-0.5 bg-gray-100 rounded text-gray-700">{order.status}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">Amount:</span>
                        <span className="font-bold text-primary">${order.totalAmount?.toLocaleString()}</span>
                    </div>

                    {/* Explicit View Button */}
                    <button
                        onClick={() => setExpanded(!expanded)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                        <Eye className="w-4 h-4" />
                        {expanded ? 'Hide Details' : 'View'}
                    </button>

                    <div onClick={() => setExpanded(!expanded)} className="cursor-pointer">
                        {expanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                    </div>
                </div>
            </div>

            {expanded && (
                <div className="p-6 border-t border-gray-100 bg-white">
                    {docsLoading ? (
                        <div className="text-center py-4"><Loader className="w-6 h-6 animate-spin mx-auto text-primary" /></div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Proforma Invoice Card */}
                            <div className="border border-gray-200 rounded-lg p-4 flex flex-col h-full bg-slate-50">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-sm text-slate-700">Proforma Invoice</span>
                                    {piDoc ? <Check className="w-4 h-4 text-green-500" /> : <span className="w-4 h-4 text-slate-300" />}
                                </div>
                                <div className="mt-auto">
                                    {piDoc && <p className="text-xs text-gray-500 mb-2">{piDoc.documentNumber}</p>}
                                    <div className="flex gap-2">
                                        {piDoc ? (
                                            <button
                                                onClick={() => downloadDocument(piDoc._id, `${piDoc.documentNumber}.pdf`)}
                                                className="flex-1 bg-white border border-gray-300 text-gray-700 py-1.5 rounded text-xs font-medium hover:bg-gray-50 flex items-center justify-center gap-1"
                                            >
                                                <Download className="w-3 h-3" /> PDF
                                            </button>
                                        ) : null}

                                        <button
                                            onClick={() => setModalOpen('PI')}
                                            disabled={piLoading || updateLoading}
                                            className={`flex-1 py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 shadow-sm ${piDoc
                                                ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                                : 'bg-primary text-white hover:bg-primary-hover'
                                                }`}
                                        >
                                            <Edit className="w-3 h-3" /> {piDoc ? 'Regenerate' : 'Prepare'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Commercial Invoice Card */}
                            <div className="border border-gray-200 rounded-lg p-4 flex flex-col h-full bg-slate-50">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-sm text-slate-700">Commercial Invoice</span>
                                    {ciDoc ? <Check className="w-4 h-4 text-green-500" /> : <span className="w-4 h-4 text-slate-300" />}
                                </div>
                                <div className="mt-auto">
                                    {ciDoc ? (
                                        <>
                                            <p className="text-xs text-gray-500 mb-2">{ciDoc.documentNumber}</p>
                                            <button
                                                onClick={() => downloadDocument(ciDoc._id, `${ciDoc.documentNumber}.pdf`)}
                                                className="w-full bg-white border border-gray-300 text-gray-700 py-1.5 rounded text-xs font-medium hover:bg-gray-50 flex items-center justify-center gap-1"
                                            >
                                                <Download className="w-3 h-3" /> PDF
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => setModalOpen('CI')}
                                            disabled={ciLoading || !piDoc}
                                            className={`w-full py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 shadow-sm ${!piDoc ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700'}`}
                                        >
                                            <Plus className="w-3 h-3" /> Prepare
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Packing List Card */}
                            <div className="border border-gray-200 rounded-lg p-4 flex flex-col h-full bg-slate-50">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-sm text-slate-700">Packing List</span>
                                    {plDoc ? <Check className="w-4 h-4 text-green-500" /> : <span className="w-4 h-4 text-slate-300" />}
                                </div>
                                <div className="mt-auto">
                                    {plDoc ? (
                                        <>
                                            <p className="text-xs text-gray-500 mb-2">{plDoc.documentNumber}</p>
                                            <button
                                                onClick={() => downloadDocument(plDoc._id, `${plDoc.documentNumber}.pdf`)}
                                                className="w-full bg-white border border-gray-300 text-gray-700 py-1.5 rounded text-xs font-medium hover:bg-gray-50 flex items-center justify-center gap-1"
                                            >
                                                <Download className="w-3 h-3" /> PDF
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => setModalOpen('PL')}
                                            disabled={plLoading || !piDoc}
                                            className={`w-full py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 shadow-sm ${!piDoc ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-purple-600 text-white hover:bg-purple-700'}`}
                                        >
                                            <Plus className="w-3 h-3" /> Prepare
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* AWB / Tracking Card */}
                            <div className="border border-gray-200 rounded-lg p-4 flex flex-col h-full bg-slate-50">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-sm text-slate-700">AWB / Tracking</span>
                                    {awbDoc ? <Check className="w-4 h-4 text-green-500" /> : <span className="w-4 h-4 text-slate-300" />}
                                </div>
                                <div className="mt-auto">
                                    {awbDoc ? (
                                        <>
                                            <p className="text-xs text-gray-500 mb-2 truncate">{awbDoc.metadata?.courier} - {awbDoc.metadata?.trackingNumber}</p>
                                            <div className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded text-center mb-1">Shipped</div>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => setModalOpen('AWB')}
                                            disabled={awbLoading || !ciDoc}
                                            className={`w-full py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 shadow-sm ${!ciDoc ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-orange-500 text-white hover:bg-orange-600'}`}
                                        >
                                            <Truck className="w-3 h-3" /> Upload AWB
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Modals */}
                    <PreparePIModal isOpen={modalOpen === 'PI'} onClose={() => setModalOpen(null)} order={order} onGenerate={handleGeneratePI} />
                    <PrepareCIModal isOpen={modalOpen === 'CI'} onClose={() => setModalOpen(null)} onGenerate={handleGenerateCI} />
                    <PreparePLModal isOpen={modalOpen === 'PL'} onClose={() => setModalOpen(null)} onGenerate={handleGeneratePL} />

                    {/* AWB Modal */}
                    {modalOpen === 'AWB' && (
                        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
                            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                                <h3 className="text-lg font-bold mb-4">Upload Shipping Details</h3>
                                <form onSubmit={handleUploadAWB} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Courier Name</label>
                                        <input type="text" required className="w-full border rounded-lg px-3 py-2" value={awbData.courier} onChange={e => setAwbData({ ...awbData, courier: e.target.value })} placeholder="DHL, FedEx..." />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Tracking Number</label>
                                        <input type="text" required className="w-full border rounded-lg px-3 py-2" value={awbData.trackingNumber} onChange={e => setAwbData({ ...awbData, trackingNumber: e.target.value })} placeholder="123456789" />
                                    </div>
                                    <div className="flex justify-end gap-2 mt-6">
                                        <button type="button" onClick={() => setModalOpen(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                                        <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">Upload & Mark Shipped</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const SellerDocuments = () => {
    const { data: response, isLoading } = useGetSellerOrdersQuery();
    const orders = response?.data || [];
    const [searchParams] = useSearchParams();
    const autoGenOrderId = searchParams.get('orderId');

    return (
        <div className="p-8 max-w-7xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-heading font-bold text-gray-900">Seller Documents</h1>
                <p className="text-gray-500 mt-2">Generate and manage export documents for your orders</p>
            </div>

            {isLoading ? (
                <div className="text-center py-12"><Loader className="w-8 h-8 animate-spin mx-auto text-primary" /></div>
            ) : (
                <div>
                    {orders.length === 0 ? (
                        <div className="bg-yellow-50 border border-yellow-200 p-6 rounded-xl mb-8">
                            <p className="text-yellow-800">No orders found.</p>
                        </div>
                    ) : null}

                    {orders.map(order => (
                        <OrderDocumentRow
                            key={order._id}
                            order={order}
                            autoExpand={order._id === autoGenOrderId}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default SellerDocuments;
