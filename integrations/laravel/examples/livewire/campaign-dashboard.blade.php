<x-fjord::provider :material="$material" :theme="$dark ? 'dark' : 'light'" background="aurora"
    style="display:grid;gap:1rem;padding:1rem;grid-template-columns:minmax(0,1fr)">
    <x-fjord::card>
        <small>Sample report</small>
        <h2>Campaign analytics</h2>
        <div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))">
            <div class="fj-field">
                <label for="period-{{ $this->getId() }}">Reporting period</label>
                <x-fjord::glass-select id="period-{{ $this->getId() }}" wire:model.live="period">
                    @foreach ($periods as $days)
                        <option value="{{ $days }}">Last {{ $days }} days</option>
                    @endforeach
                </x-fjord::glass-select>
            </div>
            <div class="fj-field">
                <label for="material-{{ $this->getId() }}">Material</label>
                <x-fjord::glass-select id="material-{{ $this->getId() }}" wire:model.live="material">
                    @foreach ($materials as $finish)
                        <option value="{{ $finish }}">{{ ucfirst($finish) }}</option>
                    @endforeach
                </x-fjord::glass-select>
            </div>
        </div>
        <p><label><x-fjord::glass-switch wire:model.live="dark" /> Dark mode</label></p>
        <p><label><x-fjord::glass-switch wire:model.live="showRate" /> Show click rate</label></p>
        <p><label><x-fjord::glass-switch wire:model.live="showChannels" /> Show channel breakdown</label></p>
        <p role="status">Last {{ $period }} days · {{ number_format($delivered) }} delivered · {{ number_format($clicks) }} clicks</p>
    </x-fjord::card>
    @if ($showRate)
        <x-fjord::metric-card wire:key="rate-{{ $this->getId() }}" label="Click rate"
            :value="$delivered ? round(100 * $clicks / $delivered, 1).'%' : 'No deliveries'">
            Clicks divided by delivered messages across both channels.
        </x-fjord::metric-card>
    @endif
    @if ($showChannels)
        <x-fjord::table wire:key="channels-{{ $this->getId() }}" caption="Channel breakdown">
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
        </x-fjord::table>
    @endif
</x-fjord::provider>
