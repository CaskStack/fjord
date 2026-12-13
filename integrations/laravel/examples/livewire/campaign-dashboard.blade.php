<x-fjord::card>
    <small>Sample report</small>
    <h2>Campaign analytics</h2>
    <div class="fj-field">
        <label for="period-{{ $this->getId() }}">Reporting period</label>
        <x-fjord::glass-select id="period-{{ $this->getId() }}" wire:model.live="period">
            @foreach ($periods as $days)
                <option value="{{ $days }}">Last {{ $days }} days</option>
            @endforeach
        </x-fjord::glass-select>
    </div>
    <p><label><x-fjord::glass-switch wire:model.live="showRate" /> Show click rate</label></p>
    <p><label><x-fjord::glass-switch wire:model.live="showChannels" /> Show channel breakdown</label></p>
    <p role="status">Last {{ $period }} days · {{ number_format($delivered) }} delivered · {{ number_format($clicks) }} clicks</p>
    @if ($showRate)
        <div wire:key="rate-{{ $this->getId() }}">
            <h3>Click rate</h3>
            <strong>{{ $delivered ? round(100 * $clicks / $delivered, 1).'%' : 'No deliveries' }}</strong>
            <p>Clicks divided by delivered messages across both channels.</p>
        </div>
    @endif
    @if ($showChannels)
        <table wire:key="channels-{{ $this->getId() }}">
            <caption>Channel breakdown</caption>
            <thead><tr><th scope="col">Channel</th><th scope="col">Delivered</th><th scope="col">Clicks</th></tr></thead>
            <tbody>
            @foreach ($rows as $row)
                <tr>
                    <th scope="row">{{ $row['channel'] }}</th>
                    <td>{{ number_format($row['delivered']) }}</td>
                    <td>{{ number_format($row['clicks']) }}</td>
                </tr>
            @endforeach
            </tbody>
        </table>
    @endif
</x-fjord::card>
